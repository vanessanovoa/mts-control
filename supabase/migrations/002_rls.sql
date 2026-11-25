-- MTS Control · 002_rls.sql
-- Políticas de seguridad por fila (Row Level Security).

alter table public.perfiles enable row level security;
alter table public.inspecciones enable row level security;
alter table public.importaciones_lotes enable row level security;
alter table public.app_settings enable row level security;

-- Funciones auxiliares de seguridad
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
create policy "Perfiles: lectura para usuarios activos"
  on public.perfiles for select to authenticated
  using (public.estoy_activo());

create policy "Perfiles: actualizar propia clave"
  on public.perfiles for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Políticas de INSPECCIONES
create policy "Inspecciones: lectura para usuarios activos"
  on public.inspecciones for select to authenticated
  using (public.estoy_activo());

create policy "Inspecciones: inserción por admin y auditores"
  on public.inspecciones for insert to authenticated
  with check (public.puedo_editar());

create policy "Inspecciones: actualización por admin y auditores"
  on public.inspecciones for update to authenticated
  using (public.puedo_editar())
  with check (public.puedo_editar());

create policy "Inspecciones: eliminación solo admin"
  on public.inspecciones for delete to authenticated
  using (public.soy_admin());

-- Políticas de IMPORTACIONES_LOTES
create policy "Lotes: lectura para usuarios activos"
  on public.importaciones_lotes for select to authenticated
  using (public.estoy_activo());

create policy "Lotes: inserción por admin y auditores"
  on public.importaciones_lotes for insert to authenticated
  with check (public.puedo_editar());

-- Políticas de APP_SETTINGS
create policy "Settings: lectura para usuarios activos"
  on public.app_settings for select to authenticated
  using (public.estoy_activo());

create policy "Settings: actualización solo admin"
  on public.app_settings for update to authenticated
  using (public.soy_admin())
  with check (public.soy_admin());

-- Promover al primer administrador del sistema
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
