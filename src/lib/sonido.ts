/**
 * Sonidos generados con el navegador (no hace falta ningún archivo de audio).
 * Los navegadores solo permiten sonar después de que la persona toca la
 * pantalla una vez; por eso cocina y mesera tienen un botón "Activar sonido".
 */

let contexto: AudioContext | null = null;

function obtenerContexto(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  contexto ??= new Ctx();
  return contexto;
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

function tocarNotas(notas: { f: number; t: number; d: number }[], volumen = 0.35) {
  const ctx = obtenerContexto();
  if (!ctx || ctx.state !== "running") return;
  const inicio = ctx.currentTime + 0.02;
  for (const n of notas) {
    const osc = ctx.createOscillator();
    const gan = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = n.f;
    gan.gain.setValueAtTime(0.0001, inicio + n.t);
    gan.gain.exponentialRampToValueAtTime(volumen, inicio + n.t + 0.015);
    gan.gain.exponentialRampToValueAtTime(0.0001, inicio + n.t + n.d);
    osc.connect(gan).connect(ctx.destination);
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
