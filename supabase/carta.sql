-- =============================================================================
-- COMANDAS CHOMY'S — carta editable y PIN de administración
-- Cómo usarlo: Supabase → SQL Editor → New query → pega TODO este archivo → Run.
-- Requiere haber ejecutado antes `esquema.sql`. Se puede ejecutar más de una vez.
--
-- Seguridad:
--   * Cualquiera puede LEER la carta (las meseras la necesitan).
--   * Para CAMBIARLA hay que pasar el PIN, y el PIN se revisa aquí, en la base
--     de datos (no en el celular). Se guarda cifrado: nadie puede leerlo.
--   * 5 intentos fallidos seguidos → bloqueo de 10 minutos.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- La carta: una sola fila con todas las categorías y productos.
create table if not exists public.carta (
  id             smallint primary key default 1 check (id = 1),
  categorias     jsonb not null check (jsonb_typeof(categorias) = 'array'),
  actualizado_en timestamptz not null default now()
);

alter table public.carta enable row level security;
grant select on public.carta to anon;
drop policy if exists "leer carta" on public.carta;
create policy "leer carta" on public.carta for select to anon using (true);
-- Sin políticas de escritura: solo se cambia con guardar_carta() y el PIN.

-- Carta inicial (la misma de la carta virtual). No pisa una carta ya guardada.
insert into public.carta (id, categorias)
values (1, '[{"id": "pollos", "nombre": "Pollos", "productos": [{"id": "pollo-a-la-brasa", "nombre": "Pollo a la brasa", "variantes": [{"nombre": "1/8 de pollo", "precio": 12}, {"nombre": "1/4 de pollo", "precio": 17}, {"nombre": "1/2 pollo", "precio": 33}, {"nombre": "Pollo entero", "precio": 64}]}]}, {"id": "promociones", "nombre": "Promos", "productos": [{"id": "promo-1", "nombre": "Promoción 1", "incluye": ["1/2 pollo a la brasa", "Gaseosa de 600 ml"], "precio": 35}, {"id": "promo-2", "nombre": "Promoción 2", "incluye": ["1 pollo a la brasa", "1/4 de pollo a la brasa", "Gaseosa de 1.5 L"], "precio": 75}, {"id": "promo-3", "nombre": "Promoción 3", "incluye": ["1 pollo a la brasa", "Porción de chaufa", "Gaseosa de 1.5 L"], "precio": 75}, {"id": "promo-4", "nombre": "Promoción 4", "incluye": ["4 presas de 1/4 de broster", "Gaseosa de 1.5 L"], "precio": 93}, {"id": "promo-5", "nombre": "Promoción 5", "incluye": ["1 pollo a la brasa", "1/2 pollo a la brasa", "Gaseosa de 2.25 L"], "precio": 100}]}, {"id": "mostros", "nombre": "Mostros", "productos": [{"id": "mostro", "nombre": "Mostro", "variantes": [{"nombre": "1/8 mostrito", "precio": 15}, {"nombre": "1/4 mostro", "precio": 20}]}]}, {"id": "bebidas", "nombre": "Bebidas", "productos": [{"id": "inca-kola", "nombre": "Inca Kola", "variantes": [{"nombre": "Inca Kola personal", "precio": null}, {"nombre": "Inca Kola 1 L", "precio": null}, {"nombre": "Inca Kola 1.5 L", "precio": null}, {"nombre": "Inca Kola 2.25 L", "precio": null}]}, {"id": "coca-cola", "nombre": "Coca-Cola", "variantes": [{"nombre": "Coca-Cola personal", "precio": null}, {"nombre": "Coca-Cola 1 L", "precio": null}, {"nombre": "Coca-Cola 1.5 L", "precio": null}, {"nombre": "Coca-Cola 2.25 L", "precio": null}]}, {"id": "agua", "nombre": "Agua San Luis", "precio": null}, {"id": "frugos", "nombre": "Frugos del Valle", "variantes": [{"nombre": "Frugos personal", "precio": null}, {"nombre": "Frugos 1 L", "precio": null}]}]}, {"id": "extras", "nombre": "Extras", "productos": [{"id": "papas", "nombre": "Porción de papas fritas", "precio": null}, {"id": "chaufa", "nombre": "Porción de arroz chaufa", "precio": null}, {"id": "arroz", "nombre": "Porción de arroz blanco", "precio": null}, {"id": "ensalada", "nombre": "Porción de ensalada", "precio": null}, {"id": "cremas", "nombre": "Cremas adicionales", "precio": null}]}]'::jsonb)
on conflict (id) do nothing;

-- El PIN vive en un esquema privado que la app no puede ver.
create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

create table if not exists privado.seguridad (
  id                smallint primary key default 1 check (id = 1),
  pin_hash          text,
  intentos_fallidos int not null default 0,
  bloqueado_hasta   timestamptz
);
insert into privado.seguridad (id) values (1) on conflict (id) do nothing;
alter table privado.seguridad enable row level security; -- sin políticas: solo las funciones de abajo la usan

-- Revisa el PIN y lleva la cuenta de intentos. Devuelve: ok | sin_pin |
-- pin_incorrecto | bloqueado:<minutos>. No lanza errores a propósito, para que
-- los intentos fallidos SÍ queden guardados.
create or replace function privado.comprobar_pin(p_pin text)
returns text
language plpgsql
security definer
set search_path = privado, extensions, pg_temp
as $$
declare
  s privado.seguridad;
begin
  select * into s from privado.seguridad where id = 1 for update;
  if s.pin_hash is null then
    return 'sin_pin';
  end if;
  if s.bloqueado_hasta is not null and s.bloqueado_hasta > now() then
    return 'bloqueado:' || ceil(extract(epoch from (s.bloqueado_hasta - now())) / 60)::int;
  end if;
  if p_pin is null or crypt(p_pin, s.pin_hash) <> s.pin_hash then
    if s.intentos_fallidos + 1 >= 5 then
      update privado.seguridad set intentos_fallidos = 0, bloqueado_hasta = now() + interval '10 minutes' where id = 1;
      return 'bloqueado:10';
    end if;
    update privado.seguridad set intentos_fallidos = s.intentos_fallidos + 1 where id = 1;
    return 'pin_incorrecto';
  end if;
  update privado.seguridad set intentos_fallidos = 0, bloqueado_hasta = null where id = 1;
  return 'ok';
end $$;

revoke all on function privado.comprobar_pin(text) from public, anon, authenticated;

-- ¿Ya se creó un PIN?
create or replace function public.tiene_pin()
returns boolean
language sql
security definer
set search_path = privado, pg_temp
as $$
  select pin_hash is not null from privado.seguridad where id = 1;
$$;

-- Crea el PIN la primera vez (solo funciona si todavía no existe uno).
create or replace function public.crear_pin(p_pin text)
returns text
language plpgsql
security definer
set search_path = privado, extensions, pg_temp
as $$
begin
  if p_pin is null or p_pin !~ '^[0-9]{4,6}$' then
    return 'pin_invalido';
  end if;
  update privado.seguridad
     set pin_hash = crypt(p_pin, gen_salt('bf')), intentos_fallidos = 0, bloqueado_hasta = null
   where id = 1 and pin_hash is null;
  if not found then
    return 'ya_existe';
  end if;
  return 'ok';
end $$;

create or replace function public.verificar_pin(p_pin text)
returns text
language plpgsql
security definer
set search_path = privado, extensions, pg_temp
as $$
begin
  return privado.comprobar_pin(p_pin);
end $$;

create or replace function public.cambiar_pin(p_actual text, p_nuevo text)
returns text
language plpgsql
security definer
set search_path = privado, extensions, pg_temp
as $$
declare
  r text;
begin
  if p_nuevo is null or p_nuevo !~ '^[0-9]{4,6}$' then
    return 'pin_invalido';
  end if;
  r := privado.comprobar_pin(p_actual);
  if r <> 'ok' then
    return r;
  end if;
  update privado.seguridad set pin_hash = crypt(p_nuevo, gen_salt('bf')) where id = 1;
  return 'ok';
end $$;

create or replace function public.guardar_carta(p_pin text, p_categorias jsonb)
returns text
language plpgsql
security definer
set search_path = public, privado, extensions, pg_temp
as $$
declare
  r text;
begin
  if p_categorias is null or jsonb_typeof(p_categorias) <> 'array' or pg_column_size(p_categorias) > 200000 then
    return 'carta_invalida';
  end if;
  r := privado.comprobar_pin(p_pin);
  if r <> 'ok' then
    return r;
  end if;
  update public.carta set categorias = p_categorias, actualizado_en = now() where id = 1;
  return 'ok';
end $$;

revoke all on function public.tiene_pin() from public;
revoke all on function public.crear_pin(text) from public;
revoke all on function public.verificar_pin(text) from public;
revoke all on function public.cambiar_pin(text, text) from public;
revoke all on function public.guardar_carta(text, jsonb) from public;
grant execute on function public.tiene_pin() to anon;
grant execute on function public.crear_pin(text) to anon;
grant execute on function public.verificar_pin(text) to anon;
grant execute on function public.cambiar_pin(text, text) to anon;
grant execute on function public.guardar_carta(text, jsonb) to anon;

-- Tiempo real: cuando se guarda la carta, todos los celulares la reciben.
do $$
begin
  alter publication supabase_realtime add table public.carta;
exception when duplicate_object then null;
end $$;

-- -----------------------------------------------------------------------------
-- ¿OLVIDASTE EL PIN? Ejecuta SOLO esta línea en el SQL Editor y vuelve a
-- entrar a /carta: te pedirá crear uno nuevo.
--   update privado.seguridad set pin_hash = null, intentos_fallidos = 0, bloqueado_hasta = null where id = 1;
-- -----------------------------------------------------------------------------
