-- ============================================================================================
-- InspectIA · MTS Control · BASE DE DATOS · BORRADOR PARA REVISIÓN
--
-- Es una propuesta, NO está aprobada ni aplicada en ningún servidor. La explicación, el diagrama y los
-- puntos que hay que decidir están en «Base de datos.md».
--
-- Motor supuesto: PostgreSQL 15 o superior (compatible con Supabase). Nombres en español, sin tildes.
-- Etapas: 1 estructura y empresas · 2 usuarios · 3 nómina · 4 catálogo · 5 visitas e informes ·
--         6 transversales (registro de cambios, importaciones, parámetros) · 7 permisos ·
--         8 vistas del dashboard · 9 etapas posteriores del Grupo DESA.
-- Todo dato de ejemplo es inventado. Las personas y los correos reales viven solo en la base, nunca en el repositorio.
-- ============================================================================================

-- ---------- Tipos cerrados (si un valor puede crecer, se usa una tabla y no un tipo) ----------
create type modalidad_empresa  as enum ('consultora', 'licencia');
create type estado_registro    as enum ('activo', 'baja');                    -- baja lógica: nada se borra
create type estado_validacion  as enum ('pendiente', 'validado');
create type rol_usuario        as enum ('admin_general', 'admin_empresa', 'inspector_consultora', 'inspector_empresa',
                                        'visor_consultora', 'visor_empresa', 'grupo_desa');
create type estado_usuario     as enum ('por_validar', 'activo', 'baja');
create type cargo_persona      as enum ('oficial', 'ayudante', 'chofer');
create type bloque_eval        as enum ('metodo', 'epp_oficial', 'epp_ayudante', 'herramienta', 'vehiculo');
create type respuesta_cumple   as enum ('si', 'no', 'na');
create type estado_elemento    as enum ('bien', 'regular', 'mal');
create type estado_visita      as enum ('enviada', 'cerrada', 'anulada');     -- el borrador vive en el dispositivo
create type origen_visita      as enum ('sistema', 'historico');
create type criticidad_item    as enum ('critico', 'mayor', 'menor');
create type situacion_al_cargar as enum ('validado', 'pendiente', 'bloqueado');

-- ============================================================================================
-- 1. ESTRUCTURA Y EMPRESAS
-- Grupo DESA → distribuidoras → sucursales → zonas. Una sucursal puede tener varias zonas y una zona puede
-- servir a más de una distribuidora. Una empresa se carga una sola vez: en su alta se indica en qué
-- distribuidoras, sucursales/localidades y zonas de DESA trabaja (empresa_sucursal y empresa_sucursal_zona)
-- y, aparte, cuáles son sus propias sucursales (sucursal_empresa).
-- ============================================================================================
create table distribuidora (
  id      smallint generated always as identity primary key,
  codigo  text    not null unique,                  -- EDEN, EDEA, EDELAP, EDES
  nombre  text    not null,
  activa  boolean not null default true
);

create table zona (
  id      int generated always as identity primary key,
  nombre  text    not null unique,
  activa  boolean not null default true
);

create table sucursal (
  id                int generated always as identity primary key,
  distribuidora_id  smallint not null references distribuidora(id),
  nombre            text     not null,
  validacion        estado_validacion not null default 'validado',   -- una sucursal que carga un inspector queda 'pendiente'
  cobertura         text     check (cobertura in ('nucleo', 'gira')),
  distancia_km      numeric(6,1),
  prioridad         text     check (prioridad in ('alta', 'media', 'baja')),
  hace_inspecciones text     check (hace_inspecciones in ('si', 'parcial', 'no', 'a_confirmar')),
  estado            estado_registro not null default 'activo',
  unique (distribuidora_id, nombre)
);

create table sucursal_zona (
  sucursal_id  int not null references sucursal(id),
  zona_id      int not null references zona(id),
  primary key (sucursal_id, zona_id)
);

-- Sectores que se controlan (MANT, PNT, PODA y los que vengan): se agregan por datos, sin tocar código.
create table sector (
  codigo  text primary key check (codigo ~ '^[A-Z]{2,10}$'),
  nombre  text    not null,
  activo  boolean not null default true
);

create table empresa (
  id            uuid primary key default gen_random_uuid(),
  razon_social  text not null,
  cuit          text not null unique check (cuit ~ '^[0-9]{2}-[0-9]{8}-[0-9]$'),   -- un solo CUIT por empresa, sin repetirse
  codigo        text not null unique check (codigo ~ '^[A-Z0-9]{2,8}$'),            -- forma el código de visita; no se repite
  logo_ruta     text,                                                                -- opcional; si falta, el informe usa el nombre
  modalidad     modalidad_empresa not null default 'consultora',                     -- 'consultora': la empresa no ingresa al sistema
  estado        estado_registro   not null default 'activo',
  baja_en       timestamptz,
  creado_en     timestamptz not null default now(),
  creado_por    uuid                                                                 -- se completa con usuario(id) más abajo
);

create table empresa_sector (
  empresa_id  uuid not null references empresa(id),
  sector      text not null references sector(codigo),
  primary key (empresa_id, sector)
);

-- Sucursales donde trabaja la empresa y, dentro de cada una, sus zonas (primero la sucursal, después las zonas).
create table empresa_sucursal (
  empresa_id   uuid not null references empresa(id),
  sucursal_id  int  not null references sucursal(id),
  primary key (empresa_id, sucursal_id)
);
create table empresa_sucursal_zona (
  empresa_id   uuid not null,
  sucursal_id  int  not null,
  zona_id      int  not null,
  primary key (empresa_id, sucursal_id, zona_id),
  foreign key (empresa_id, sucursal_id) references empresa_sucursal(empresa_id, sucursal_id),
  foreign key (sucursal_id, zona_id)    references sucursal_zona(sucursal_id, zona_id)
);

-- Sucursales PROPIAS de la empresa (sus oficinas o bases). Son distintas de las sucursales/localidades de DESA.
-- En el alta, cada una indica a qué sucursal/localidad y zona de DESA corresponde: así, cuando el inspector elige
-- la sucursal de la empresa, el sistema ya sabe la sucursal, la zona y la distribuidora de DESA.
-- Las puede cargar el inspector: quedan pendientes hasta que el administrador les asigna la sucursal y la zona de DESA.
create table sucursal_empresa (
  id           int generated always as identity primary key,
  empresa_id   uuid not null references empresa(id),
  nombre       text not null,
  ciudad       text,
  sucursal_id  int,                                         -- sucursal/localidad de DESA a la que corresponde
  zona_id      int,                                         -- zona de esa sucursal
  validacion   estado_validacion not null default 'validado',
  estado       estado_registro not null default 'activo',
  unique (empresa_id, nombre),
  foreign key (sucursal_id) references sucursal(id),
  foreign key (sucursal_id, zona_id) references sucursal_zona(sucursal_id, zona_id),
  check (validacion = 'pendiente' or (sucursal_id is not null and zona_id is not null))
);

-- Destinatarios del mail: por empresa y por sector (de 1 a 4 por sector; la copia a la consultora es fija y no se guarda acá).
create table destinatario (
  id          int generated always as identity primary key,
  empresa_id  uuid not null references empresa(id),
  sector      text not null references sector(codigo),
  nombre      text not null,
  correo      text not null check (correo ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  unique (empresa_id, sector, correo),
  foreign key (empresa_id, sector) references empresa_sector(empresa_id, sector)
);

-- Contador del código de visita: VC + sector + '-' + código de empresa + '-' + número. Correlativo por empresa y sector.
create table contador_visita (
  empresa_id  uuid not null references empresa(id),
  sector      text not null references sector(codigo),
  ultimo      int  not null default 0,
  primary key (empresa_id, sector)
);

-- ============================================================================================
-- 2. USUARIOS
-- Un usuario pertenece a una sola empresa (o a ninguna, si es de la consultora o del Grupo DESA).
-- Si una persona trabaja en dos empresas, tiene dos usuarios.
-- ============================================================================================
create table usuario (
  id                  uuid primary key,                         -- mismo id que el sistema de ingreso (en Supabase: auth.users)
  nombre              text not null,
  correo              text not null,
  rol                 rol_usuario not null,
  empresa_id          uuid references empresa(id),
  estado              estado_usuario not null default 'por_validar',
  debe_cambiar_clave  boolean not null default true,            -- primer ingreso y clave provisoria
  validado_en         timestamptz,
  validado_por        uuid references usuario(id),
  creado_en           timestamptz not null default now(),
  creado_por          uuid references usuario(id),
  -- los roles de empresa llevan empresa; los de la consultora y DESA no
  check ((rol in ('admin_empresa', 'inspector_empresa', 'visor_empresa')) = (empresa_id is not null)),
  -- solo los inspectores pasan por validación; el resto entra activo
  check (rol in ('inspector_consultora', 'inspector_empresa') or estado <> 'por_validar')
);
create unique index usuario_correo_uq on usuario (lower(correo));
alter table empresa add constraint empresa_creado_por_fk foreign key (creado_por) references usuario(id);

-- Cuántos usuarios por rol puede tener una empresa: valor general y excepciones autorizadas.
create table limite_usuario (
  rol     rol_usuario primary key,
  maximo  smallint not null
);
create table limite_usuario_empresa (
  empresa_id  uuid not null references empresa(id),
  rol         rol_usuario not null,
  maximo      smallint not null,
  autorizado_por  uuid references usuario(id),
  autorizado_en   timestamptz not null default now(),
  primary key (empresa_id, rol)
);

create table recuperacion_clave (
  id           bigint generated always as identity primary key,
  usuario_id   uuid not null references usuario(id),
  pedida_en    timestamptz not null default now(),
  atendida_en  timestamptz,
  atendida_por uuid references usuario(id)
);

-- ============================================================================================
-- 3. NÓMINA: PERSONAS Y VEHÍCULOS (siempre dentro de la empresa; nunca se mezclan entre empresas)
-- ============================================================================================
create table persona (
  id              uuid primary key default gen_random_uuid(),
  empresa_id      uuid not null references empresa(id),
  dni             text not null check (dni ~ '^[0-9]{6,9}$'),
  apellido_nombre text not null,
  cargo           cargo_persona not null,
  validacion      estado_validacion not null default 'pendiente',
  validado_en     timestamptz,
  validado_por    uuid references usuario(id),
  estado          estado_registro not null default 'activo',
  origen          text not null default 'manual' check (origen in ('manual', 'en_visita', 'importacion')),
  creado_en       timestamptz not null default now(),
  creado_por      uuid references usuario(id),
  unique (empresa_id, dni)                                    -- clave: DNI dentro de la empresa
);

create table tipo_vehiculo (
  id      smallint generated always as identity primary key,
  nombre  text not null unique                                 -- hidrogrúa, hidroelevador, automóvil, utilitario, camioneta, camión
);

create table vehiculo (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references empresa(id),
  dominio       text not null,
  marca         text not null,
  modelo        text not null,
  tipo_id       smallint not null references tipo_vehiculo(id),
  validacion    estado_validacion not null default 'pendiente',
  validado_en   timestamptz,
  validado_por  uuid references usuario(id),
  estado        estado_registro not null default 'activo',
  origen        text not null default 'manual' check (origen in ('manual', 'en_visita', 'importacion')),
  creado_en     timestamptz not null default now(),
  creado_por    uuid references usuario(id),
  unique (empresa_id, dominio)                                -- clave: dominio dentro de la empresa
);

-- ============================================================================================
-- 4. CATÁLOGO DE EVALUACIÓN (qué se controla y cuánto pesa)
-- Peso: Alto 3, Moderado 2, Bajo 1. La criticidad (crítico, mayor, menor) es otra cosa y todavía no está definida.
-- ============================================================================================
create table metodo (
  id      text primary key check (id ~ '^MTS-[0-9]{2}$'),
  nombre  text not null,
  activo  boolean not null default true
);
create table metodo_paso (
  metodo_id  text     not null references metodo(id),
  nro        smallint not null check (nro between 1 and 10),
  texto      text     not null,
  peso       smallint not null check (peso in (1, 2, 3)),
  primary key (metodo_id, nro)
);
create table empresa_metodo (                                  -- qué métodos usa cada empresa
  empresa_id  uuid not null references empresa(id),
  metodo_id   text not null references metodo(id),
  primary key (empresa_id, metodo_id)
);

-- Ítems de EPP del oficial, EPP del ayudante, herramientas y vehículo.
create table item (
  id          int generated always as identity primary key,
  bloque      bloque_eval not null check (bloque <> 'metodo'),
  texto       text     not null,
  peso        smallint not null check (peso in (1, 2, 3)),
  criticidad  criticidad_item,                                -- null hasta que se defina el criterio
  orden       smallint not null default 0,
  activo      boolean  not null default true,
  unique (bloque, texto)
);
create table item_sector (                                      -- en qué sectores aparece cada ítem
  item_id  int  not null references item(id),
  sector   text not null references sector(codigo),
  primary key (item_id, sector)
);
create table empresa_item (                                     -- matriz por empresa (herramientas, vehículo). Sin filas = catálogo completo
  empresa_id  uuid not null references empresa(id),
  item_id     int  not null references item(id),
  primary key (empresa_id, item_id)
);

-- ============================================================================================
-- 5. VISITAS E INFORMES
-- La visita guarda el estado actual. Cada corrección archiva la versión anterior en visita_version.
-- Cada respuesta guarda el peso que tenía el ítem ese día, para que un cambio de pesos no altere visitas viejas.
-- ============================================================================================
create table visita (
  id                  uuid primary key default gen_random_uuid(),
  codigo              text not null unique,                    -- VCMANT-DNOR-002 (lo arma siguiente_codigo_visita)
  empresa_id          uuid not null references empresa(id),
  sector              text not null references sector(codigo),
  numero              int  not null,
  tipo                text not null default 'campo' check (tipo in ('campo', 'obrador')),
  origen              origen_visita not null default 'sistema',
  estado              estado_visita not null default 'enviada',
  version             smallint not null default 1,
  inspector_id        uuid references usuario(id),             -- null solo en histórico, donde no hay usuario del sistema
  inspector_nombre    text not null,                           -- como figura en el informe
  cuadrilla           text not null check (cuadrilla ~ '^[A-Za-z0-9 /-]{1,12}$'),
  fecha_visita        date not null,
  hora_visita         time,
  sucursal_empresa_id int references sucursal_empresa(id),     -- la elige el inspector: sucursal de la empresa que se inspecciona
  sucursal_id         int references sucursal(id),             -- sucursal/localidad de DESA: se copia de la sucursal de la empresa al enviar
  zona_id             int,                                     -- zona: se copia igual (la distribuidora sale de la sucursal)
  foreign key (sucursal_id, zona_id) references sucursal_zona(sucursal_id, zona_id),
  ciudad              text,
  direccion           text,
  ra9                 text,
  nis                 text,                                    -- solo PNT
  tension_bt          boolean not null default false,
  tension_mt          boolean not null default false,
  observacion_general text,
  firma_ruta          text,                                    -- imagen de la firma dibujada
  enviada_en          timestamptz not null default now(),
  datos_origen        jsonb,                                   -- histórico: la fila original del Excel
  url_documento_origen text,                                   -- histórico: el PDF que quedó en Drive
  unique (empresa_id, sector, numero),
  check (origen = 'historico' or tension_bt or tension_mt),
  check (origen = 'historico' or inspector_id is not null),
  check (origen = 'historico' or sucursal_empresa_id is not null)
);
create index visita_fecha_idx on visita (fecha_visita);
create index visita_sucursal_idx on visita (sucursal_id);

create table visita_version (                                  -- versiones anteriores, para volver a verlas
  visita_id     uuid not null references visita(id),
  version       smallint not null,
  guardada_en   timestamptz not null default now(),
  guardada_por  uuid references usuario(id),
  motivo        text not null,
  datos         jsonb not null,                                -- copia completa de la visita y sus respuestas antes de corregir
  primary key (visita_id, version)
);

create table visita_persona (
  id                   uuid primary key default gen_random_uuid(),
  visita_id            uuid not null references visita(id) on delete cascade,
  persona_id           uuid not null references persona(id),
  rol_en_visita        cargo_persona not null,                 -- el chofer se evalúa como oficial
  situacion_al_cargar  situacion_al_cargar not null default 'validado',
  observacion          text,
  unique (visita_id, persona_id)
);

create table visita_vehiculo (
  id                   uuid primary key default gen_random_uuid(),
  visita_id            uuid not null references visita(id) on delete cascade,
  vehiculo_id          uuid not null references vehiculo(id),
  situacion_al_cargar  situacion_al_cargar not null default 'validado',
  obs_vehiculo         text,
  obs_herramientas     text,
  unique (visita_id, vehiculo_id)
);

create table visita_metodo (
  id          uuid primary key default gen_random_uuid(),
  visita_id   uuid not null references visita(id) on delete cascade,
  metodo_id   text not null references metodo(id),
  orden       smallint not null check (orden between 1 and 10),
  observacion text,
  obtenido    numeric(8,2),                                    -- se guarda para el dashboard; en el histórico viene del Excel
  asignado    numeric(8,2),
  unique (visita_id, metodo_id)                                -- un método no se repite en la visita
);

create table respuesta (
  id                bigint generated always as identity primary key,
  visita_id         uuid not null references visita(id) on delete cascade,
  bloque            bloque_eval not null,
  visita_metodo_id  uuid references visita_metodo(id) on delete cascade,
  visita_persona_id uuid references visita_persona(id) on delete cascade,
  visita_vehiculo_id uuid references visita_vehiculo(id) on delete cascade,
  paso_nro          smallint,                                  -- solo métodos
  item_id           int references item(id),                   -- EPP, herramientas y vehículo
  cumple            respuesta_cumple not null,
  estado            estado_elemento,                           -- Bien / Regular / Mal: solo EPP y herramientas, y solo si cumple = 'si'
  peso              smallint not null check (peso in (1, 2, 3)),
  check ((bloque = 'metodo' and visita_metodo_id is not null and paso_nro is not null and item_id is null and visita_persona_id is null and visita_vehiculo_id is null)
      or (bloque in ('epp_oficial', 'epp_ayudante') and visita_persona_id is not null and item_id is not null and visita_metodo_id is null and visita_vehiculo_id is null)
      or (bloque in ('herramienta', 'vehiculo') and visita_vehiculo_id is not null and item_id is not null and visita_metodo_id is null and visita_persona_id is null)),
  check ((bloque in ('epp_oficial', 'epp_ayudante', 'herramienta') and cumple = 'si') = (estado is not null))
);
create index respuesta_visita_idx on respuesta (visita_id);

-- Puntaje de cada bloque, guardado al enviar. Se puede recalcular desde las respuestas (ver v_puntaje_calculado).
create table visita_puntaje (
  visita_id  uuid not null references visita(id) on delete cascade,
  bloque     bloque_eval not null,
  obtenido   numeric(8,2) not null,
  asignado   numeric(8,2) not null,
  primary key (visita_id, bloque)
);

create table visita_foto (
  id         bigint generated always as identity primary key,
  visita_id  uuid not null references visita(id) on delete cascade,
  orden      smallint not null check (orden between 1 and 5),
  ruta       text not null,                                    -- archivo en el almacenamiento privado
  leyenda    text,
  unique (visita_id, orden)
);

create table informe (                                         -- un PDF por versión de la visita
  id          bigint generated always as identity primary key,
  visita_id   uuid not null references visita(id) on delete cascade,
  version     smallint not null,
  pdf_ruta    text not null,
  generado_en timestamptz not null default now(),
  unique (visita_id, version)
);

create table envio_mail (
  id            bigint generated always as identity primary key,
  visita_id     uuid references visita(id),
  version       smallint,
  tipo          text not null check (tipo in ('informe', 'corregido', 'bloqueo', 'alta_empresa', 'inspector_validado', 'clave')),
  destinatarios text[] not null,
  asunto        text not null,
  estado        text not null default 'pendiente' check (estado in ('pendiente', 'enviado', 'error')),
  enviado_en    timestamptz,
  error         text
);

-- ============================================================================================
-- 6. TRANSVERSALES
-- ============================================================================================
create table auditoria (                                       -- registro de cambios: quién, cuándo, qué
  id          bigint generated always as identity primary key,
  ocurrio_en  timestamptz not null default now(),
  usuario_id  uuid,
  accion      text not null check (accion in ('alta', 'cambio', 'baja', 'reactivacion', 'validacion', 'importacion')),
  tabla       text not null,
  registro_id text,
  empresa_id  uuid,
  antes       jsonb,
  despues     jsonb
);
create index auditoria_empresa_idx on auditoria (empresa_id, ocurrio_en);

create table importacion (
  id           bigint generated always as identity primary key,
  tipo         text not null check (tipo in ('historico', 'personal', 'vehiculos')),
  archivo      text not null,
  empresa_id   uuid references empresa(id),
  usuario_id   uuid not null references usuario(id),
  filas_total  int not null,
  filas_ok     int not null,
  filas_error  int not null,
  detalle      jsonb,
  creado_en    timestamptz not null default now()
);

create table parametro (                                       -- valores que se ajustan sin tocar código
  clave        text primary key,
  valor        jsonb not null,
  descripcion  text
);

-- Valores iniciales (los de los relevamientos).
insert into sector (codigo, nombre) values ('MANT', 'Mantenimiento'), ('PNT', 'Pérdidas No Técnicas'), ('PODA', 'Poda');
insert into distribuidora (codigo, nombre) values ('EDEN', 'EDEN'), ('EDEA', 'EDEA'), ('EDELAP', 'EDELAP'), ('EDES', 'EDES');
insert into tipo_vehiculo (nombre) values ('Hidrogrúa'), ('Hidroelevador'), ('Automóvil'), ('Utilitario'), ('Camioneta'), ('Camión');
insert into limite_usuario (rol, maximo) values ('admin_empresa', 1), ('visor_empresa', 2), ('inspector_empresa', 2), ('admin_general', 2);
insert into parametro (clave, valor, descripcion) values
  ('horas_correccion',   '168',                                  'Plazo para corregir una visita: 7 días'),
  ('semaforo',           '{"satisfactorio": 90, "aceptable": 75}', 'Cortes del semáforo, en porcentaje'),
  ('ranking',            '{"min_visitas": 4, "campo": 0.5, "obrador": 0.2, "siniestralidad": 0.3}', 'Ranking provisorio'),
  ('objetivo_semanal',   '10',                                   'Visitas por inspector por semana'),
  ('maximo_fotos',       '5',                                    'Fotos por visita'),
  ('maximo_destinatarios_sector', '4',                           'Destinatarios por empresa y sector');

-- ---------- Funciones de apoyo ----------
-- Número siguiente de la visita, de forma atómica: dos envíos a la vez no pueden recibir el mismo número.
create function siguiente_codigo_visita(p_empresa uuid, p_sector text)
returns table (numero int, codigo text) language plpgsql as $$
declare v_num int; v_cod text;
begin
  insert into contador_visita (empresa_id, sector, ultimo) values (p_empresa, p_sector, 1)
  on conflict (empresa_id, sector) do update set ultimo = contador_visita.ultimo + 1
  returning ultimo into v_num;
  select 'VC' || p_sector || '-' || e.codigo || '-' || lpad(v_num::text, 3, '0') into v_cod from empresa e where e.id = p_empresa;
  return query select v_num, v_cod;
end $$;

-- Regla de puntaje: SÍ suma el peso; NO suma 0; N/A suma 0 y sale del denominador.
-- En EPP y herramientas, Bien suma el 100 % del peso, Regular el 50 % y Mal 0 % (el denominador no cambia).
create view v_puntaje_calculado as
select visita_id, bloque,
       sum(case when cumple = 'na' then 0 else peso end)::numeric(8,2) as asignado,
       sum(case when cumple = 'si'
                then peso * case coalesce(estado, 'bien') when 'bien' then 1 when 'regular' then 0.5 else 0 end
                else 0 end)::numeric(8,2) as obtenido
from respuesta
group by visita_id, bloque;

-- Una visita se puede corregir durante el plazo (7 días por defecto).
create function visita_editable(p_enviada timestamptz) returns boolean language sql stable as $$
  select now() < p_enviada + make_interval(hours => (select (valor #>> '{}')::int from parametro where clave = 'horas_correccion'))
$$;

-- Máximo de 4 destinatarios por empresa y sector.
create function controlar_destinatarios() returns trigger language plpgsql as $$
begin
  if (select count(*) from destinatario where empresa_id = new.empresa_id and sector = new.sector)
     >= (select (valor #>> '{}')::int from parametro where clave = 'maximo_destinatarios_sector') then
    raise exception 'Una empresa puede tener hasta 4 destinatarios por sector';
  end if;
  return new;
end $$;
create trigger destinatario_maximo before insert on destinatario for each row execute function controlar_destinatarios();

-- Cantidad de usuarios por rol y por empresa (1 administrador, 2 visores y 2 inspectores, salvo excepción autorizada).
create function controlar_limite_usuarios() returns trigger language plpgsql as $$
declare v_max int;
begin
  if new.empresa_id is null or new.estado = 'baja' then return new; end if;
  select coalesce((select maximo from limite_usuario_empresa where empresa_id = new.empresa_id and rol = new.rol),
                  (select maximo from limite_usuario where rol = new.rol)) into v_max;
  if v_max is not null and (select count(*) from usuario where empresa_id = new.empresa_id and rol = new.rol and estado <> 'baja' and id <> new.id) >= v_max then
    raise exception 'La empresa ya tiene el máximo de usuarios para este rol; hace falta autorización';
  end if;
  return new;
end $$;
create trigger usuario_limite before insert or update of rol, empresa_id, estado on usuario for each row execute function controlar_limite_usuarios();

-- Registro de cambios: se engancha a las tablas que importan.
create function auditar() returns trigger language plpgsql as $$
declare v_empresa uuid; v_fila jsonb;
begin
  v_fila := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_empresa := case tg_table_name when 'empresa' then (v_fila ->> 'id')::uuid else (v_fila ->> 'empresa_id')::uuid end;
  insert into auditoria (usuario_id, accion, tabla, registro_id, empresa_id, antes, despues)
  values (nullif(current_setting('app.usuario_id', true), '')::uuid,
          case tg_op when 'INSERT' then 'alta' when 'DELETE' then 'baja' else 'cambio' end,
          tg_table_name, v_fila ->> 'id', v_empresa,
          case when tg_op = 'INSERT' then null else to_jsonb(old) end,
          case when tg_op = 'DELETE' then null else to_jsonb(new) end);
  return null;
end $$;
create trigger auditar_empresa      after insert or update or delete on empresa      for each row execute function auditar();
create trigger auditar_usuario      after insert or update or delete on usuario      for each row execute function auditar();
create trigger auditar_persona      after insert or update or delete on persona      for each row execute function auditar();
create trigger auditar_vehiculo     after insert or update or delete on vehiculo     for each row execute function auditar();
create trigger auditar_destinatario after insert or update or delete on destinatario for each row execute function auditar();
create trigger auditar_visita       after insert or update or delete on visita       for each row execute function auditar();

-- ============================================================================================
-- 7. PERMISOS POR FILA (quién ve y modifica qué). Es la barrera que asegura que cada empresa vea solo lo suyo.
-- usuario_actual() toma el id del usuario que inició sesión (en Supabase: auth.uid()).
-- ============================================================================================
create function usuario_actual() returns uuid language sql stable as $$
  select nullif(current_setting('app.usuario_id', true), '')::uuid
$$;

-- Rol del usuario, solo si está activo: un inspector por validar no tiene rol y por eso no puede trabajar.
create function rol_actual() returns rol_usuario language sql stable security definer as $$
  select rol from usuario where id = usuario_actual() and estado = 'activo'
$$;
create function empresa_actual() returns uuid language sql stable security definer as $$
  select empresa_id from usuario where id = usuario_actual() and estado = 'activo'
$$;

-- Ver una empresa: el administrador general y el Grupo DESA ven todas (DESA también las dadas de baja);
-- la consultora ve las activas; el resto, solo la propia si está activa.
create function puede_ver_empresa(p_empresa uuid) returns boolean language sql stable security definer as $$
  select case rol_actual()
    when 'admin_general' then true
    when 'grupo_desa'    then true
    when 'inspector_consultora' then exists (select 1 from empresa e where e.id = p_empresa and e.estado = 'activo')
    when 'visor_consultora'     then exists (select 1 from empresa e where e.id = p_empresa and e.estado = 'activo')
    when 'admin_empresa'     then p_empresa = empresa_actual() and exists (select 1 from empresa e where e.id = p_empresa and e.estado = 'activo')
    when 'inspector_empresa' then p_empresa = empresa_actual() and exists (select 1 from empresa e where e.id = p_empresa and e.estado = 'activo')
    when 'visor_empresa'     then p_empresa = empresa_actual() and exists (select 1 from empresa e where e.id = p_empresa and e.estado = 'activo')
    else false end
$$;

alter table empresa  enable row level security;
alter table persona  enable row level security;
alter table vehiculo enable row level security;
alter table visita   enable row level security;
alter table usuario  enable row level security;

create policy empresa_ver  on empresa  for select using (puede_ver_empresa(id));
create policy empresa_alta on empresa  for all    using (rol_actual() = 'admin_general') with check (rol_actual() = 'admin_general');

create policy persona_ver  on persona  for select using (puede_ver_empresa(empresa_id));
create policy persona_mod  on persona  for all
  using      (rol_actual() = 'admin_general' or (rol_actual() = 'admin_empresa' and empresa_id = empresa_actual()))
  with check (rol_actual() = 'admin_general' or (rol_actual() = 'admin_empresa' and empresa_id = empresa_actual()));
-- El inspector agrega personas al vuelo, siempre pendientes de validar.
create policy persona_vuelo on persona for insert
  with check (rol_actual() in ('inspector_consultora', 'inspector_empresa') and validacion = 'pendiente'
              and (rol_actual() = 'inspector_consultora' or empresa_id = empresa_actual()));

create policy vehiculo_ver on vehiculo for select using (puede_ver_empresa(empresa_id));
create policy vehiculo_mod on vehiculo for all
  using      (rol_actual() = 'admin_general' or (rol_actual() = 'admin_empresa' and empresa_id = empresa_actual()))
  with check (rol_actual() = 'admin_general' or (rol_actual() = 'admin_empresa' and empresa_id = empresa_actual()));
create policy vehiculo_vuelo on vehiculo for insert
  with check (rol_actual() in ('inspector_consultora', 'inspector_empresa') and validacion = 'pendiente'
              and (rol_actual() = 'inspector_consultora' or empresa_id = empresa_actual()));

create policy visita_ver on visita for select using (puede_ver_empresa(empresa_id));
-- Cargar: el administrador general y los inspectores (el de empresa, solo en su empresa). El administrador de empresa no hace visitas.
create policy visita_alta on visita for insert with check (
  rol_actual() = 'admin_general'
  or (rol_actual() = 'inspector_consultora' and inspector_id = usuario_actual())
  or (rol_actual() = 'inspector_empresa' and inspector_id = usuario_actual() and empresa_id = empresa_actual()));
-- Corregir: administrador general siempre; inspector, las propias; administrador de empresa, las de su empresa; los tres dentro del plazo.
create policy visita_corregir on visita for update using (
  rol_actual() = 'admin_general'
  or (visita_editable(enviada_en) and (
        (rol_actual() in ('inspector_consultora', 'inspector_empresa') and inspector_id = usuario_actual())
     or (rol_actual() = 'admin_empresa' and empresa_id = empresa_actual()))));

create policy usuario_ver on usuario for select using (
  id = usuario_actual() or rol_actual() = 'admin_general' or (rol_actual() = 'admin_empresa' and empresa_id = empresa_actual()));
create policy usuario_mod on usuario for all
  using      (rol_actual() = 'admin_general'
              or (rol_actual() = 'admin_empresa' and empresa_id = empresa_actual() and rol in ('inspector_empresa', 'visor_empresa')))
  with check (rol_actual() = 'admin_general'
              or (rol_actual() = 'admin_empresa' and empresa_id = empresa_actual() and rol in ('inspector_empresa', 'visor_empresa')));
-- Las demás tablas siguen el mismo criterio: lo que cuelga de una empresa se ve con puede_ver_empresa();
-- lo que cuelga de una visita, con la empresa de esa visita.

-- ============================================================================================
-- 8. VISTAS PARA EL DASHBOARD Y EL INICIO
-- ============================================================================================
create view v_visita_resumen as
select v.id, v.codigo, v.empresa_id, e.razon_social as empresa, v.sector, v.cuadrilla, v.fecha_visita, v.inspector_nombre,
       v.sucursal_id, s.nombre as sucursal, z.nombre as zona, se.nombre as sucursal_empresa, s.distribuidora_id, d.codigo as distribuidora, v.origen, v.version,
       coalesce(sum(p.obtenido), 0)::numeric(8,2) as obtenido,
       coalesce(sum(p.asignado), 0)::numeric(8,2) as asignado,
       case when coalesce(sum(p.asignado), 0) > 0 then round(sum(p.obtenido) / sum(p.asignado) * 100, 1) end as porcentaje
from visita v
join empresa e on e.id = v.empresa_id
left join sucursal s on s.id = v.sucursal_id
left join zona z on z.id = v.zona_id
left join sucursal_empresa se on se.id = v.sucursal_empresa_id
left join distribuidora d on d.id = s.distribuidora_id
left join visita_puntaje p on p.visita_id = v.id
where v.estado <> 'anulada'
group by v.id, e.razon_social, s.nombre, z.nombre, se.nombre, s.distribuidora_id, d.codigo;

-- Ranking provisorio de contratistas: promedio del porcentaje de sus visitas de campo; entran con el mínimo de visitas.
create view v_ranking_contratista as
select r.empresa_id, r.empresa, count(*) as visitas, round(avg(r.porcentaje), 1) as indice_campo,
       count(*) >= (select (valor ->> 'min_visitas')::int from parametro where clave = 'ranking') as entra_al_ranking
from v_visita_resumen r
where r.porcentaje is not null
group by r.empresa_id, r.empresa;

-- ============================================================================================
-- 9. ETAPAS POSTERIORES DEL GRUPO DESA (ver «Relevamiento Grupo DESA.md»)
-- ============================================================================================
-- Desvíos: cada «No» (y «Mal») de un ítem con criticidad genera un desvío con plazo; la alerta a DESA se registra.
create table desvio (
  id            bigint generated always as identity primary key,
  visita_id     uuid not null references visita(id),
  respuesta_id  bigint not null references respuesta(id),
  criticidad    criticidad_item not null,
  plazo         date not null,                                  -- crítico: inmediato · mayor: 48 h · menor: 7 días
  estado        text not null default 'abierto' check (estado in ('abierto', 'corregido', 'verificado')),
  verificado_en_visita uuid references visita(id)
);
create table alerta_desa (
  id            bigint generated always as identity primary key,
  visita_id     uuid not null references visita(id),
  criticidad    criticidad_item not null,
  emitida_en    timestamptz not null default now(),
  emitida_por   uuid references usuario(id),
  destinatarios text[] not null
);

-- Planificación: visitas programadas por inspector, contra el objetivo semanal.
create table planificacion (
  id               bigint generated always as identity primary key,
  inspector_id     uuid not null references usuario(id),
  empresa_id       uuid not null references empresa(id),
  sucursal_id      int references sucursal(id),
  sector           text not null references sector(codigo),
  fecha_programada date not null,
  estado           text not null default 'programada' check (estado in ('programada', 'realizada', 'no_realizada')),
  motivo           text,
  visita_id        uuid references visita(id)                   -- pasa a «realizada» al enviar el formulario
);

-- Siniestralidad: dato estadístico, sin información médica.
create table siniestralidad (
  empresa_id  uuid not null references empresa(id),
  periodo     date not null,                                   -- primer día del mes
  accidentes  int  not null check (accidentes >= 0),
  primary key (empresa_id, periodo)
);

-- Base legal con recordatorios.
create table norma (
  id            int generated always as identity primary key,
  nombre        text not null,
  articulo      text,
  exige         text not null,
  obliga_a      text,
  cobertura     text check (cobertura in ('campo', 'documental', 'fuera_de_alcance')),
  motivo        text,
  verificacion  text,
  vigente       boolean not null default true,
  actualizada_en date
);
create table item_norma (item_id int not null references item(id), norma_id int not null references norma(id), primary key (item_id, norma_id));
create table norma_lectura (norma_id int not null references norma(id), usuario_id uuid not null references usuario(id), leida_en timestamptz not null default now(), primary key (norma_id, usuario_id));
