// =============================================================================
// COMANDAS CHOMY'S — función "avisar" (Supabase Edge Function)
// La llama la base de datos (ver supabase/notificaciones.sql) cuando:
//   - entra un pedido nuevo        → avisa a COCINA
//   - un pedido de mesa está listo → avisa a la MESERA que lo tomó
//   - un delivery está listo       → avisa a los REPARTIDORES
//
// No necesita secretos a mano: la clave compartida y las claves VAPID viven en
// la tabla privado.config (las VAPID se crean solas la primera vez).
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY ya vienen puestas por Supabase.
//
// Importante: en la configuración de la función, «Verify JWT» va APAGADO
// (la protege la clave compartida `aviso_secreto`).
// =============================================================================

import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

type Config = { aviso_secreto?: string; vapid_publica?: string; vapid_privada?: string };
let config: Config | null = null;

/** Lee la configuración; si todavía no hay claves VAPID, las crea y guarda. */
async function obtenerConfig(): Promise<Config> {
  if (config?.vapid_privada) return config;
  const { data, error } = await supabase.rpc("config_avisos");
  if (error) throw new Error(error.message);
  let c = data as Config;
  if (!c.vapid_publica || !c.vapid_privada) {
    const nuevas = webpush.generateVAPIDKeys();
    const r = await supabase.rpc("guardar_vapid", { p_publica: nuevas.publicKey, p_privada: nuevas.privateKey });
    if (r.error) throw new Error(r.error.message);
    c = r.data as Config;
  }
  webpush.setVapidDetails("https://comandas-chomys.vercel.app", c.vapid_publica!, c.vapid_privada!);
  config = c;
  return c;
}

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-aviso, authorization, apikey" };

type Pedido = { id: string; numero: number; mesa: string; mesera: string; estado: string; delivery: boolean };
type Suscripcion = { endpoint: string; rol: string; p256dh: string; auth: string; nombre: string };
type Aviso = { title: string; body: string; url: string; tag: string };

/** A quién avisar y qué decir. */
function decidir(p: Pedido): { rol: string; aviso: Aviso; soloMesera?: string } | null {
  if (p.estado === "pendiente") {
    return {
      rol: "cocina",
      aviso: { title: `Nuevo pedido: ${p.mesa}`, body: `Pedido #${p.numero}. Toca para abrir cocina.`, url: "/cocina", tag: `nuevo-${p.id}` },
    };
  }
  if (p.estado === "listo" && p.delivery) {
    return {
      rol: "delivery",
      aviso: { title: `Listo para salir: ${p.mesa.replace("Delivery · ", "")}`, body: "Toca para ver la dirección.", url: "/delivery", tag: `listo-${p.mesa}` },
    };
  }
  if (p.estado === "listo") {
    return {
      rol: "mesera",
      soloMesera: p.mesera,
      aviso: { title: `¡${p.mesa} listo para recoger!`, body: `Pedido #${p.numero}`, url: "/mesera", tag: `listo-${p.mesa}` },
    };
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const c = await obtenerConfig();
  const cuerpo = await req.json().catch(() => ({}));

  // La app pide la clave PÚBLICA (la crea si todavía no existe). No es secreta.
  if (cuerpo?.accion === "clave") {
    return Response.json({ clave: c.vapid_publica }, { headers: cors });
  }

  if (!c.aviso_secreto || req.headers.get("x-aviso") !== c.aviso_secreto) {
    return new Response("No autorizado", { status: 401 });
  }
  const pedido = cuerpo as Pedido;
  const plan = decidir(pedido);
  if (!plan) return Response.json({ enviados: 0 });

  const { data, error } = await supabase.from("suscripciones").select("*").eq("rol", plan.rol);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  // Igual que en la app: a la mesera solo le llegan SUS pedidos (o todos, si no puso nombre).
  const destinos = (data as Suscripcion[]).filter(
    (s) => !plan.soloMesera || !s.nombre || s.nombre === plan.soloMesera,
  );

  const mensaje = JSON.stringify(plan.aviso);
  const resultados = await Promise.allSettled(
    destinos.map((s) =>
      webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, mensaje, {
        TTL: 600, // si el celular está sin señal más de 10 minutos, el aviso ya no sirve
        urgency: "high",
      }),
    ),
  );

  // Las direcciones que el navegador ya dio de baja se borran.
  const vencidas = destinos.filter((_, i) => {
    const r = resultados[i];
    const codigo = r.status === "rejected" ? (r.reason as { statusCode?: number })?.statusCode : undefined;
    return codigo === 404 || codigo === 410;
  });
  for (const s of vencidas) {
    await supabase.from("suscripciones").delete().eq("endpoint", s.endpoint).eq("rol", s.rol);
  }

  return Response.json({
    enviados: resultados.filter((r) => r.status === "fulfilled").length,
    fallidos: resultados.filter((r) => r.status === "rejected").length,
    borrados: vencidas.length,
  });
});
