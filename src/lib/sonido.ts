/**
 * Sonidos generados con el navegador (no hace falta ningún archivo de audio).
 * Los navegadores solo permiten sonar después de que la persona toca la
 * pantalla una vez; por eso cocina y mesera tienen un botón "Activar sonido".
 */

let contexto: AudioContext | null = null;
let salida: AudioNode | null = null;

/** Volumen de los timbres (0 a 1). Antes era 0.35 con onda suave; ahora suena el doble de fuerte. */
const VOLUMEN = 0.6;

function obtenerContexto(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  contexto ??= new Ctx();
  return contexto;
}

/**
 * Todo pasa por un "limitador" (compresor): sube el volumen sin que el
 * parlante del celular se sature ni suene distorsionado.
 */
function obtenerSalida(ctx: AudioContext): AudioNode {
  if (!salida) {
    const limitador = ctx.createDynamicsCompressor();
    limitador.threshold.value = -6;
    limitador.knee.value = 6;
    limitador.ratio.value = 12;
    limitador.attack.value = 0.002;
    limitador.release.value = 0.15;
    limitador.connect(ctx.destination);
    salida = limitador;
  }
  return salida;
}

/** Llamar dentro de un toque/clic para que el navegador permita sonar luego. */
export async function desbloquearSonido(): Promise<boolean> {
  const ctx = obtenerContexto();
  if (!ctx) return false;
  try {
    if (ctx.state === "suspended") await ctx.resume();
    tocarNotas([{ f: 660, t: 0, d: 0.08 }], 0.05);
    return ctx.state === "running";
  } catch {
    return false;
  }
}

function tocarNotas(notas: { f: number; t: number; d: number }[], volumen = VOLUMEN) {
  const ctx = obtenerContexto();
  if (!ctx || ctx.state !== "running") return;
  const inicio = ctx.currentTime + 0.02;
  const destino = obtenerSalida(ctx);
  for (const n of notas) {
    const osc = ctx.createOscillator();
    const gan = ctx.createGain();
    // Onda "cuadrada": suena más metálica y se escucha mejor con el ruido del local.
    osc.type = "square";
    osc.frequency.value = n.f;
    gan.gain.setValueAtTime(0.0001, inicio + n.t);
    gan.gain.exponentialRampToValueAtTime(volumen, inicio + n.t + 0.015);
    gan.gain.exponentialRampToValueAtTime(0.0001, inicio + n.t + n.d);
    osc.connect(gan).connect(destino);
    osc.start(inicio + n.t);
    osc.stop(inicio + n.t + n.d + 0.05);
  }
}

/** Cocina: llegó un pedido nuevo (timbre de tres notas, repetido). */
export function sonarPedidoNuevo() {
  const timbre = [
    { f: 784, t: 0, d: 0.18 },
    { f: 988, t: 0.16, d: 0.18 },
    { f: 1319, t: 0.32, d: 0.35 },
  ];
  tocarNotas([...timbre, ...timbre.map((n) => ({ ...n, t: n.t + 0.8 }))]);
}

/** Mesera: un pedido suyo está listo para recoger. */
export function sonarPedidoListo() {
  tocarNotas([
    { f: 1047, t: 0, d: 0.15 },
    { f: 1047, t: 0.2, d: 0.15 },
    { f: 1568, t: 0.4, d: 0.4 },
  ]);
  try {
    navigator.vibrate?.([250, 120, 250, 120, 400]);
  } catch {
    // Algunos navegadores (iPhone) no vibran desde la web.
  }
}

/** Repartidor: un delivery está listo para salir (bocina de dos tonos). */
export function sonarDeliveryListo() {
  const bocina = [
    { f: 880, t: 0, d: 0.22 },
    { f: 660, t: 0.25, d: 0.22 },
  ];
  tocarNotas([...bocina, ...bocina.map((n) => ({ ...n, t: n.t + 0.6 })), ...bocina.map((n) => ({ ...n, t: n.t + 1.2 }))]);
  try {
    navigator.vibrate?.([400, 150, 400, 150, 400]);
  } catch {
    // iPhone no vibra desde la web.
  }
}
