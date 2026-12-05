-- =============================================================================
-- COMANDAS CHOMY'S — tabla de pedidos para Supabase
-- Cómo usarlo: Supabase → SQL Editor → New query → pega TODO este archivo → Run.
-- Solo se ejecuta una vez.
-- =============================================================================

create table if not exists public.pedidos (
  id             uuid primary key default gen_random_uuid(),
  numero         bigint generated always as identity,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  mesa           text not null check (char_length(mesa) between 1 and 60),
  mesera         text not null default '' check (char_length(mesera) <= 40),
  lineas         jsonb not null check (jsonb_typeof(lineas) = 'array' and jsonb_array_length(lineas) between 1 and 60),
  nota           text not null default '' check (char_length(nota) <= 300),
  estado         text not null default 'pendiente'
                 check (estado in ('pendiente', 'preparando', 'listo', 'en_camino', 'entregado', 'anulado')),
  pagado         boolean not null default false,
  pagado_en      timestamptz,
  metodo_pago    text
);

create index if not exists pedidos_abiertos on public.pedidos (mesa) where pagado = false;
create index if not exists pedidos_creado_en on public.pedidos (creado_en);

-- Guarda la hora de cada cambio (sirve para no mostrar datos viejos).
create or replace function public.tocar_actualizado_en()
returns trigger language plpgsql as $$
begin
  new.actualizado_en := now();
  return new;
end $$;

drop trigger if exists pedidos_actualizado_en on public.pedidos;
create trigger pedidos_actualizado_en
  before update on public.pedidos
  for each row execute function public.tocar_actualizado_en();

-- Permisos: la app no usa contraseñas (así lo elegimos), por eso el público
-- puede leer, crear y modificar pedidos, pero NUNCA borrarlos.
alter table public.pedidos enable row level security;
grant select, insert, update on public.pedidos to anon;

drop policy if exists "leer pedidos" on public.pedidos;
create policy "leer pedidos" on public.pedidos for select to anon using (true);

drop policy if exists "crear pedidos" on public.pedidos;
-- Un pedido nuevo entra "pendiente" (va a cocina) o "entregado" (solo bebidas
-- de una mesa: se suman a la cuenta sin pasar por cocina).
create policy "crear pedidos" on public.pedidos for insert to anon
  with check (estado in ('pendiente', 'entregado') and pagado = false);

drop policy if exists "cambiar pedidos" on public.pedidos;
create policy "cambiar pedidos" on public.pedidos for update to anon using (true) with check (true);

-- Activa el "tiempo real": Supabase avisará a todos los celulares de cada cambio.
do $$
begin
  alter publication supabase_realtime add table public.pedidos;
exception when duplicate_object then null;
end $$;
