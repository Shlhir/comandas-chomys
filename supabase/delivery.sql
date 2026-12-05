-- =============================================================================
-- COMANDAS CHOMY'S — actualización: área de delivery
-- Cómo usarlo: Supabase → SQL Editor → New query → pega TODO este archivo → Run.
-- Requiere haber ejecutado antes `esquema.sql`, `carta.sql` y `bebidas.sql`.
-- Se puede ejecutar más de una vez.
--
-- Qué agrega:
--   * pedidos.delivery: datos del cliente, zona, envío, pago y repartidor.
--   * El estado "en_camino" (el repartidor ya salió).
--   * carta.zonas: zonas de delivery con su costo de envío (se editan con PIN).
--   * Carpeta de fotos "yape" (Supabase Storage). Cualquiera con la app puede
--     subir una foto, pero solo se pueden borrar las de más de 30 días.
-- =============================================================================

-- 1) Datos del delivery dentro de cada pedido.
alter table public.pedidos add column if not exists delivery jsonb;
alter table public.pedidos drop constraint if exists pedidos_delivery_valido;
alter table public.pedidos add constraint pedidos_delivery_valido
  check (delivery is null or (jsonb_typeof(delivery) = 'object' and pg_column_size(delivery) < 4000));

-- 2) Nuevo estado "en_camino".
do $$
declare
  r record;
begin
  for r in
    select conname from pg_constraint
     where conrelid = 'public.pedidos'::regclass and contype = 'c'
       and pg_get_constraintdef(oid) like '%estado%' and conname <> 'pedidos_estado_valido'
  loop
    execute format('alter table public.pedidos drop constraint %I', r.conname);
  end loop;
end $$;
alter table public.pedidos drop constraint if exists pedidos_estado_valido;
alter table public.pedidos add constraint pedidos_estado_valido
  check (estado in ('pendiente', 'preparando', 'listo', 'en_camino', 'entregado', 'anulado'));

-- 3) Zonas de delivery (se guardan junto a la carta).
alter table public.carta add column if not exists zonas jsonb not null default '[]'::jsonb;
alter table public.carta drop constraint if exists carta_zonas_validas;
alter table public.carta add constraint carta_zonas_validas check (jsonb_typeof(zonas) = 'array');

create or replace function public.guardar_zonas(p_pin text, p_zonas jsonb)
returns text
language plpgsql
security definer
set search_path = public, privado, extensions, pg_temp
as $$
declare
  r text;
begin
  if p_zonas is null or jsonb_typeof(p_zonas) <> 'array' or pg_column_size(p_zonas) > 20000 then
    return 'zonas_invalidas';
  end if;
  r := privado.comprobar_pin(p_pin);
  if r <> 'ok' then
    return r;
  end if;
  update public.carta set zonas = p_zonas, actualizado_en = now() where id = 1;
  return 'ok';
end $$;

revoke all on function public.guardar_zonas(text, jsonb) from public;
grant execute on function public.guardar_zonas(text, jsonb) to anon;

-- 4) Fotos del Yape: carpeta pública (las direcciones son imposibles de adivinar),
--    máximo 1 MB por foto y solo imágenes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('yape', 'yape', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "yape subir" on storage.objects;
create policy "yape subir" on storage.objects for insert to anon
  with check (bucket_id = 'yape');

-- Borrar (y ver la lista) solo fotos de más de 30 días: lo hace la caja sola.
drop policy if exists "yape ver antiguas" on storage.objects;
create policy "yape ver antiguas" on storage.objects for select to anon
  using (bucket_id = 'yape' and created_at < now() - interval '30 days');

drop policy if exists "yape borrar antiguas" on storage.objects;
create policy "yape borrar antiguas" on storage.objects for delete to anon
  using (bucket_id = 'yape' and created_at < now() - interval '30 days');
