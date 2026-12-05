-- =============================================================================
-- COMANDAS CHOMY'S — actualización: bebidas que no pasan por cocina
-- Cómo usarlo: Supabase → SQL Editor → New query → pega este archivo → Run.
-- Se puede ejecutar más de una vez. (Ya está incluido en `esquema.sql`.)
-- =============================================================================
drop policy if exists "crear pedidos" on public.pedidos;
create policy "crear pedidos" on public.pedidos for insert to anon
  with check (estado in ('pendiente', 'entregado') and pagado = false);
