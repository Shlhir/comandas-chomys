-- =============================================================================
-- COMANDAS CHOMY'S — notificaciones con la app cerrada (Web Push)
-- Cómo usarlo: Supabase → SQL Editor → New query → pega TODO este archivo → Run.
-- Requiere: esquema.sql, carta.sql, bebidas.sql y delivery.sql. Se puede
-- ejecutar más de una vez.
--
-- Cómo funciona:
--   1. Cada celular que toca «Activar avisos» guarda aquí su "dirección de
--      avisos" (la entrega el navegador) junto con su rol y nombre.
--   2. Cuando entra un pedido nuevo o uno pasa a «listo», la base de datos
--      llama a la función `avisar` (supabase/functions/avisar), que manda la
--      notificación a los celulares que corresponden.
--
-- Las claves se crean solas: la clave compartida aquí abajo, y las claves de
-- notificaciones (VAPID) la primera vez que se usa la función `avisar`.
-- Nadie tiene que copiar ni pegar claves.
-- =============================================================================

create extension if not exists pg_net with schema extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

-- Celulares suscritos. Nadie puede leerla con la clave pública de la app.
create table if not exists public.suscripciones (
  endpoint  text not null check (char_length(endpoint) between 10 and 1000),
  rol       text not null check (rol in ('cocina', 'mesera', 'delivery')),
  p256dh    text not null check (char_length(p256dh) < 200),
  auth      text not null check (char_length(auth) < 100),
  nombre    text not null default '' check (char_length(nombre) <= 40),
  creado_en timestamptz not null default now(),
  usado_en  timestamptz not null default now(),
  primary key (endpoint, rol)
);
alter table public.suscripciones enable row level security; -- sin políticas: solo las funciones de abajo
revoke all on table public.suscripciones from anon, authenticated;
grant select, delete on table public.suscripciones to service_role; -- la función `avisar`

create or replace function public.guardar_suscripcion(p_endpoint text, p_p256dh text, p_auth text, p_rol text, p_nombre text)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if p_endpoint !~ '^https://' or p_rol not in ('cocina', 'mesera', 'delivery') then
    return 'invalida';
  end if;
  insert into public.suscripciones (endpoint, rol, p256dh, auth, nombre)
  values (p_endpoint, p_rol, p_p256dh, p_auth, left(coalesce(p_nombre, ''), 40))
  on conflict (endpoint, rol) do update
    set p256dh = excluded.p256dh, auth = excluded.auth, nombre = excluded.nombre, usado_en = now();
  return 'ok';
end $$;

create or replace function public.borrar_suscripcion(p_endpoint text, p_rol text)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  delete from public.suscripciones where endpoint = p_endpoint and rol = p_rol;
$$;

revoke all on function public.guardar_suscripcion(text, text, text, text, text) from public;
revoke all on function public.borrar_suscripcion(text, text) from public;
grant execute on function public.guardar_suscripcion(text, text, text, text, text) to anon;
grant execute on function public.borrar_suscripcion(text, text) to anon;

-- Ajustes privados: clave compartida con la función `avisar` y claves VAPID.
create table if not exists privado.config (
  clave text primary key,
  valor text not null
);
alter table privado.config enable row level security;
insert into privado.config (clave, valor)
values ('aviso_secreto', encode(extensions.gen_random_bytes(24), 'hex'))
on conflict (clave) do nothing;

-- Solo para la función `avisar` (rol service_role): lee la configuración.
create or replace function public.config_avisos()
returns jsonb
language sql
security definer
set search_path = privado, pg_temp
as $$
  select coalesce(jsonb_object_agg(clave, valor), '{}'::jsonb) from privado.config;
$$;

-- Solo para la función `avisar`: guarda las claves VAPID la primera vez
-- (si ya existen, no las cambia) y devuelve las que quedaron.
create or replace function public.guardar_vapid(p_publica text, p_privada text)
returns jsonb
language plpgsql
security definer
set search_path = privado, pg_temp
as $$
begin
  insert into privado.config (clave, valor) values ('vapid_publica', p_publica) on conflict (clave) do nothing;
  insert into privado.config (clave, valor) values ('vapid_privada', p_privada) on conflict (clave) do nothing;
  return public.config_avisos();
end $$;

-- Para la app: solo la clave PÚBLICA de notificaciones (null si aún no existe).
create or replace function public.clave_avisos()
returns text
language sql
security definer
set search_path = privado, pg_temp
as $$
  select valor from privado.config where clave = 'vapid_publica';
$$;

revoke all on function public.config_avisos() from public, anon, authenticated;
revoke all on function public.guardar_vapid(text, text) from public, anon, authenticated;
grant execute on function public.config_avisos() to service_role;
grant execute on function public.guardar_vapid(text, text) to service_role;
revoke all on function public.clave_avisos() from public;
grant execute on function public.clave_avisos() to anon;

-- (Si ya ejecutaste pausar-avisos.sql, vuelve a ejecutarlo después de este
-- archivo: esa versión del disparador respeta «Pausar avisos».)
-- Llama a la función `avisar` cuando hay algo que avisar. Es asíncrono: si el
-- aviso falla, el pedido igual se guarda.
create or replace function privado.avisar_cambio()
returns trigger
language plpgsql
security definer
set search_path = public, privado, extensions, pg_temp
as $$
declare
  secreto text;
begin
  if not ((tg_op = 'INSERT' and new.estado = 'pendiente')
       or (tg_op = 'UPDATE' and new.estado = 'listo' and old.estado is distinct from 'listo')) then
    return new;
  end if;
  select valor into secreto from privado.config where clave = 'aviso_secreto';
  if secreto is null then
    return new;
  end if;
  perform net.http_post(
    url := 'https://jfmhxlmdnttbtinplduu.supabase.co/functions/v1/avisar',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-aviso', secreto),
    body := jsonb_build_object(
      'id', new.id, 'numero', new.numero, 'mesa', new.mesa, 'mesera', new.mesera,
      'estado', new.estado, 'delivery', new.delivery is not null
    ),
    timeout_milliseconds := 8000
  );
  return new;
exception when others then
  return new; -- un aviso nunca debe impedir guardar un pedido
end $$;

drop trigger if exists pedidos_avisar on public.pedidos;
create trigger pedidos_avisar
  after insert or update of estado on public.pedidos
  for each row execute function privado.avisar_cambio();
