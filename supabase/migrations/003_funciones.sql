-- MTS Control · 003_funciones.sql
-- Funciones de negocio atómicas para importación y gestión.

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

  -- Registrar lote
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
