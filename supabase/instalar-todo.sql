-- ==============================================================================
-- MTS CONTROL · INSTALACIÓN COMPLETA DE SUPABASE (001 + 002 + 003)
-- Copiá y pegá TODO este archivo en el SQL Editor de Supabase y hacé clic en RUN.
-- ==============================================================================

-- 1. TABLAS Y ESTRUCTURA BASE
create table if not exists public.perfiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nombre text not null default '',
  rol text not null check (rol in ('admin', 'auditor', 'revisor')),
  activo boolean not null default true,
  debe_cambiar_clave boolean not null default true,
  creado_en timestamptz not null default now()
);

create table if not exists public.inspecciones (
  id text primary key,
  archivo_origen text not null,
  servicio text not null check (servicio in ('MANT', 'PNT', 'PODA')),
  fecha date not null,
  hora text not null default '',
  empresa text not null,
  cuadrilla text not null,
  sucursal text not null,
  inspector text not null,
  tarea text not null default '',
  tension text not null default '',
  oficiales text not null default '',
  ayudantes text not null default '',
  vehiculo_dominio text not null default '',
  url_documento text not null default '',
  id_documento text not null default '',
  metodos jsonb not null default '[]'::jsonb,
  puntajes jsonb not null default '{}'::jsonb,
  observaciones text not null default '',
  importada_por uuid references auth.users(id),
  creada_en timestamptz not null default now(),
  actualizada_en timestamptz not null default now()
);

create index if not exists inspecciones_fecha_idx on public.inspecciones (fecha);
create index if not exists inspecciones_empresa_idx on public.inspecciones (empresa);
create index if not exists inspecciones_cuadrilla_idx on public.inspecciones (cuadrilla);
create index if not exists inspecciones_sucursal_idx on public.inspecciones (sucursal);
create index if not exists inspecciones_inspector_idx on public.inspecciones (inspector);
create index if not exists inspecciones_servicio_idx on public.inspecciones (servicio);

create table if not exists public.importaciones_lotes (
  id uuid primary key default gen_random_uuid(),
  archivo text not null,
  servicio text not null check (servicio in ('MANT', 'PNT', 'PODA')),
  filas int not null default 0,
  por uuid references auth.users(id),
  fecha timestamptz not null default now(),
  resumen jsonb not null default '{}'::jsonb
);

create table if not exists public.app_settings (
  id int primary key default 1 check (id = 1),
  umbral_aprobado int not null default 85 check (umbral_aprobado between 50 and 100),
  umbral_regular int not null default 70 check (umbral_regular between 40 and 90),
  actualizado_en timestamptz default now()
);

insert into public.app_settings (id, umbral_aprobado, umbral_regular) values (1, 85, 70)
on conflict (id) do nothing;

-- 2. SEGURIDAD Y PERMISOS (RLS)
alter table public.perfiles enable row level security;
alter table public.inspecciones enable row level security;
alter table public.importaciones_lotes enable row level security;
alter table public.app_settings enable row level security;

create or replace function public.mi_rol()
returns text language sql security definer stable search_path = public as $$
  select rol from public.perfiles where user_id = auth.uid() and activo = true;
$$;

create or replace function public.soy_admin()
returns boolean language sql security definer stable search_path = public as $$
  select exists (select 1 from public.perfiles where user_id = auth.uid() and rol = 'admin' and activo = true);
$$;

create or replace function public.puedo_editar()
returns boolean language sql security definer stable search_path = public as $$
  select exists (select 1 from public.perfiles where user_id = auth.uid() and rol in ('admin', 'auditor') and activo = true);
$$;

create or replace function public.estoy_activo()
returns boolean language sql security definer stable search_path = public as $$
  select exists (select 1 from public.perfiles where user_id = auth.uid() and activo = true);
$$;

-- Políticas de PERFILES
drop policy if exists "Perfiles: lectura para usuarios activos" on public.perfiles;
create policy "Perfiles: lectura para usuarios activos"
  on public.perfiles for select to authenticated
  using (public.estoy_activo());

drop policy if exists "Perfiles: actualizar propia clave" on public.perfiles;
create policy "Perfiles: actualizar propia clave"
  on public.perfiles for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Políticas de INSPECCIONES
drop policy if exists "Inspecciones: lectura para usuarios activos" on public.inspecciones;
create policy "Inspecciones: lectura para usuarios activos"
  on public.inspecciones for select to authenticated
  using (public.estoy_activo());

drop policy if exists "Inspecciones: inserción por admin y auditores" on public.inspecciones;
create policy "Inspecciones: inserción por admin y auditores"
  on public.inspecciones for insert to authenticated
  with check (public.puedo_editar());

drop policy if exists "Inspecciones: actualización por admin y auditores" on public.inspecciones;
create policy "Inspecciones: actualización por admin y auditores"
  on public.inspecciones for update to authenticated
  using (public.puedo_editar())
  with check (public.puedo_editar());

drop policy if exists "Inspecciones: eliminación solo admin" on public.inspecciones;
create policy "Inspecciones: eliminación solo admin"
  on public.inspecciones for delete to authenticated
  using (public.soy_admin());

-- Políticas de IMPORTACIONES_LOTES
drop policy if exists "Lotes: lectura para usuarios activos" on public.importaciones_lotes;
create policy "Lotes: lectura para usuarios activos"
  on public.importaciones_lotes for select to authenticated
  using (public.estoy_activo());

drop policy if exists "Lotes: inserción por admin y auditores" on public.importaciones_lotes;
create policy "Lotes: inserción por admin y auditores"
  on public.importaciones_lotes for insert to authenticated
  with check (public.puedo_editar());

-- Políticas de APP_SETTINGS
drop policy if exists "Settings: lectura para usuarios activos" on public.app_settings;
create policy "Settings: lectura para usuarios activos"
  on public.app_settings for select to authenticated
  using (public.estoy_activo());

drop policy if exists "Settings: actualización solo admin" on public.app_settings;
create policy "Settings: actualización solo admin"
  on public.app_settings for update to authenticated
  using (public.soy_admin())
  with check (public.soy_admin());

-- Función de Bootstrap del primer administrador
create or replace function public.bootstrap_admin(email_admin text)
returns void language plpgsql security definer search_path = public as $$
declare
  uid uuid;
begin
  if exists (select 1 from public.perfiles where rol = 'admin' and activo = true) then
    raise exception 'Ya existe al menos un administrador configurado en el sistema.';
  end if;

  select id into uid from auth.users where lower(email) = lower(email_admin);
  if uid is null then
    raise exception 'No se encontró el usuario en Authentication con el correo %', email_admin;
  end if;

  insert into public.perfiles (user_id, email, nombre, rol, activo, debe_cambiar_clave)
  values (uid, email_admin, 'Administrador Inicial', 'admin', true, false)
  on conflict (user_id) do update set
    rol = 'admin',
    activo = true,
    debe_cambiar_clave = false;
end;
$$;

revoke all on function public.bootstrap_admin(text) from public, anon, authenticated;

-- 3. FUNCIONES DE NEGOCIO
create or replace function public.importar_lote_visitas(
  p_visitas jsonb,
  p_archivo text,
  p_servicio text
)
returns jsonb language plpgsql security definer search_path = public as $$
declare
  v_elem jsonb;
  v_total int := 0;
  v_insertadas int := 0;
  v_actualizadas int := 0;
  v_id text;
  v_uid uuid := auth.uid();
begin
  if not public.puedo_editar() then
    raise exception 'No posee permisos para importar visitas.' using errcode = '42501';
  end if;

  for v_elem in select * from jsonb_array_elements(p_visitas) loop
    v_id := v_elem->>'id';
    v_total := v_total + 1;

    if exists (select 1 from public.inspecciones where id = v_id) then
      update public.inspecciones set
        fecha = (v_elem->>'fecha')::date,
        hora = coalesce(v_elem->>'hora', ''),
        empresa = v_elem->>'empresa',
        cuadrilla = v_elem->>'cuadrilla',
        sucursal = v_elem->>'sucursal',
        inspector = v_elem->>'inspector',
        tarea = coalesce(v_elem->>'tarea', ''),
        tension = coalesce(v_elem->>'tension', ''),
        oficiales = coalesce(v_elem->>'oficiales', ''),
        ayudantes = coalesce(v_elem->>'ayudantes', ''),
        vehiculo_dominio = coalesce(v_elem->>'vehiculo_dominio', ''),
        url_documento = coalesce(v_elem->>'url_documento', ''),
        id_documento = coalesce(v_elem->>'id_documento', ''),
        metodos = coalesce(v_elem->'metodos', '[]'::jsonb),
        puntajes = coalesce(v_elem->'puntajes', '{}'::jsonb),
        actualizada_en = now()
      where id = v_id;
      v_actualizadas := v_actualizadas + 1;
    else
      insert into public.inspecciones (
        id, archivo_origen, servicio, fecha, hora, empresa, cuadrilla,
        sucursal, inspector, tarea, tension, oficiales, ayudantes,
        vehiculo_dominio, url_documento, id_documento, metodos, puntajes,
        observaciones, importada_por, creada_en, actualizada_en
      ) values (
        v_id,
        p_archivo,
        p_servicio,
        (v_elem->>'fecha')::date,
        coalesce(v_elem->>'hora', ''),
        v_elem->>'empresa',
        v_elem->>'cuadrilla',
        v_elem->>'sucursal',
        v_elem->>'inspector',
        coalesce(v_elem->>'tarea', ''),
        coalesce(v_elem->>'tension', ''),
        coalesce(v_elem->>'oficiales', ''),
        coalesce(v_elem->>'ayudantes', ''),
        coalesce(v_elem->>'vehiculo_dominio', ''),
        coalesce(v_elem->>'url_documento', ''),
        coalesce(v_elem->>'id_documento', ''),
        coalesce(v_elem->'metodos', '[]'::jsonb),
        coalesce(v_elem->'puntajes', '{}'::jsonb),
        coalesce(v_elem->>'observaciones', ''),
        v_uid,
        now(),
        now()
      );
      v_insertadas := v_insertadas + 1;
    end if;
  end loop;

  insert into public.importaciones_lotes (archivo, servicio, filas, por, resumen)
  values (
    p_archivo,
    p_servicio,
    v_total,
    v_uid,
    jsonb_build_object('insertadas', v_insertadas, 'actualizadas', v_actualizadas)
  );

  return jsonb_build_object(
    'total', v_total,
    'insertadas', v_insertadas,
    'actualizadas', v_actualizadas
  );
end;
$$;

create or replace function public.guardar_observacion_visita(
  p_id text,
  p_observacion text
)
returns void language plpgsql security definer search_path = public as $$
begin
  if not public.puedo_editar() then
    raise exception 'No posee permisos para editar observaciones.' using errcode = '42501';
  end if;

  update public.inspecciones
  set observaciones = p_observacion,
      actualizada_en = now()
  where id = p_id;
end;
$$;

grant execute on function public.importar_lote_visitas(jsonb, text, text) to authenticated;
grant execute on function public.guardar_observacion_visita(text, text) to authenticated;
