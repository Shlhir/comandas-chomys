-- =============================================================================
-- COMANDAS CHOMY'S — «Pausar avisos» (para hacer pruebas sin avisar a nadie)
-- Cómo usarlo: Supabase → SQL Editor → New query → pega TODO este archivo → Run.
-- Requiere: carta.sql y notificaciones.sql. Se puede ejecutar más de una vez.
--
-- Desde /carta (con el PIN) se pausan las notificaciones de TODOS los celulares.
-- La pausa se acaba sola (por defecto a las 3 horas) para que nadie la olvide.
-- =============================================================================

alter table public.carta add column if not exists avisos_pausados_hasta timestamptz;

-- p_minutos = 0 → reactivar ya. Máximo 12 horas.
create or replace function public.pausar_avisos(p_pin text, p_minutos int)
returns text
language plpgsql
security definer
set search_path = public, privado, extensions, pg_temp
as $$
declare
  r text;
begin
  if p_minutos is null or p_minutos < 0 or p_minutos > 720 then
    return 'error:minutos';
  end if;
  r := privado.comprobar_pin(p_pin);
  if r <> 'ok' then
    return r;
  end if;
  update public.carta
     set avisos_pausados_hasta = case when p_minutos = 0 then null else now() + make_interval(mins => p_minutos) end,
         actualizado_en = now()
   where id = 1;
  return 'ok';
end $$;

revoke all on function public.pausar_avisos(text, int) from public;
grant execute on function public.pausar_avisos(text, int) to anon;

-- El disparador de avisos ahora respeta la pausa.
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
  if exists (select 1 from public.carta where id = 1 and avisos_pausados_hasta > now()) then
    return new; -- avisos en pausa (pruebas)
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
