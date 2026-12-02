-- =========================================================
-- ZongaElements · Límites para las apps conectadas por OAuth (MCP)
-- Ejecutar ANTES de activar el servidor OAuth. Re-ejecutable.
--
-- Un token de una app conectada lleva «client_id». Con estas reglas
-- solo puede tocar Finanzas y Calendario de Beneficio; la web (sin
-- client_id) sigue exactamente igual.
-- =========================================================

-- 1) user_data: solo leer, crear y cambiar 'finance' y 'profit'. Nunca borrar filas.
drop policy if exists "oauth leer"    on public.user_data;
drop policy if exists "oauth crear"   on public.user_data;
drop policy if exists "oauth cambiar" on public.user_data;
drop policy if exists "oauth borrar"  on public.user_data;
create policy "oauth leer" on public.user_data as restrictive for select to authenticated
  using ((auth.jwt() ->> 'client_id') is null or tool in ('finance', 'profit'));
create policy "oauth crear" on public.user_data as restrictive for insert to authenticated
  with check ((auth.jwt() ->> 'client_id') is null or tool in ('finance', 'profit'));
create policy "oauth cambiar" on public.user_data as restrictive for update to authenticated
  using ((auth.jwt() ->> 'client_id') is null or tool in ('finance', 'profit'))
  with check ((auth.jwt() ->> 'client_id') is null or tool in ('finance', 'profit'));
create policy "oauth borrar" on public.user_data as restrictive for delete to authenticated
  using ((auth.jwt() ->> 'client_id') is null);

-- 2) Todo lo demás (copias, avisos, Zonga HQ y archivos): cerrado a apps conectadas.
--    Si algún día se crea una tabla nueva, volver a ejecutar este archivo.
do $$
declare t record;
begin
  for t in
    select schemaname, tablename from pg_tables
    where (schemaname = 'public' and tablename <> 'user_data')
       or (schemaname = 'storage' and tablename = 'objects')
  loop
    execute format('drop policy if exists "sin apps conectadas" on %I.%I', t.schemaname, t.tablename);
    execute format('create policy "sin apps conectadas" on %I.%I as restrictive for all to authenticated
      using ((auth.jwt() ->> ''client_id'') is null) with check ((auth.jwt() ->> ''client_id'') is null)',
      t.schemaname, t.tablename);
  end loop;
end $$;

-- 3) add_backup salta RLS: una app conectada solo puede copiar lo que ya hay
--    en Finanzas o Beneficio, sin meter contenido propio en las copias.
create or replace function public.add_backup(p_tool text, p_data jsonb default null) returns void
language plpgsql security definer set search_path = public as $$
declare d jsonb := p_data;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_tool not in ('planner', 'habits', 'finance', 'orders', 'profit') then raise exception 'bad tool'; end if;
  if (auth.jwt() ->> 'client_id') is not null then
    if p_tool not in ('finance', 'profit') then raise exception 'not allowed'; end if;
    d := null;
  end if;
  if d is null then
    select data into d from user_data where user_id = auth.uid() and tool = p_tool;
  end if;
  if d is null then return; end if;
  insert into user_data_history (user_id, tool, data) values (auth.uid(), p_tool, d);
  delete from user_data_history where id in (
    select id from user_data_history
    where user_id = auth.uid() and tool = p_tool
    order by saved_at desc offset 20);
end $$;
revoke all on function public.add_backup(text, jsonb) from public;
grant execute on function public.add_backup(text, jsonb) to authenticated;
