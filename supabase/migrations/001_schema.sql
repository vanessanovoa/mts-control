-- MTS Control · 001_schema.sql
-- Ejecutar en el SQL Editor de Supabase (en orden: 001, 002, 003 o pegar instalar-todo.sql).

create table public.perfiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nombre text not null default '',
  rol text not null check (rol in ('admin', 'auditor', 'revisor')),
  activo boolean not null default true,
  debe_cambiar_clave boolean not null default true,
  creado_en timestamptz not null default now()
);

create table public.inspecciones (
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

create index inspecciones_fecha_idx on public.inspecciones (fecha);
create index inspecciones_empresa_idx on public.inspecciones (empresa);
create index inspecciones_cuadrilla_idx on public.inspecciones (cuadrilla);
create index inspecciones_sucursal_idx on public.inspecciones (sucursal);
create index inspecciones_inspector_idx on public.inspecciones (inspector);
create index inspecciones_servicio_idx on public.inspecciones (servicio);

create table public.importaciones_lotes (
  id uuid primary key default gen_random_uuid(),
  archivo text not null,
  servicio text not null check (servicio in ('MANT', 'PNT', 'PODA')),
  filas int not null default 0,
  por uuid references auth.users(id),
  fecha timestamptz not null default now(),
  resumen jsonb not null default '{}'::jsonb
);

create table public.app_settings (
  id int primary key default 1 check (id = 1),
  umbral_aprobado int not null default 85 check (umbral_aprobado between 50 and 100),
  umbral_regular int not null default 70 check (umbral_regular between 40 and 90),
  actualizado_en timestamptz default now()
);

insert into public.app_settings (id, umbral_aprobado, umbral_regular) values (1, 85, 70);
