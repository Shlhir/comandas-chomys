/**
 * MESERA PARA TABLET ANTIGUA (Chrome 93, Android 11) → https://comandas-chomys.vercel.app/mesera-antigua.html
 *
 * Chrome 93 no entiende Tailwind 4, así que esta pantalla es una página suelta
 * en HTML + CSS + JavaScript, igual que caja-antigua.html e ipad.html. Hace lo
 * mismo que /mesera (mesas, para llevar, delivery, anular, pedidos listos),
 * menos las notificaciones con la pantalla apagada. Lee y cambia las mismas
 * tablas de Supabase, preguntando cada 4 segundos.
 *
 * Al editar el script de abajo: nada de comillas ` (ni ${ ), ni funciones
 * posteriores a Chrome 93 (.at(), Object.hasOwn, etc.).
 */
import { ajustes } from "@/data/ajustes";
import { menu } from "@/data/menu";

export const dynamic = "force-static";

const PAGINA = String.raw`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Mesera Chomy's</title>
<link rel="manifest" href="/mesera.webmanifest">
<meta name="theme-color" content="#FFC52E">
<script src="https://cdnjs.cloudflare.com/ajax/libs/babel-standalone/7.26.5/babel.min.js"></script>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #fff6dc; color: #3a2614; font-family: Roboto, Arial, sans-serif; line-height: 1.35; padding-bottom: 110px; }
button, input, textarea { font-family: inherit; font-size: 17px; color: inherit; }
button { border: 0; cursor: pointer; border-radius: 12px; background: #fffdf6; min-height: 46px; padding: 6px 14px; touch-action: manipulation; }
button:disabled { opacity: 0.45; }
input, textarea { width: 100%; border: 2px solid #e9d9b4; border-radius: 10px; background: #fff; padding: 10px; margin-top: 4px; }
h2 { font-size: 21px; color: #5c3517; margin: 18px 0 8px; }
label { display: block; font-size: 15px; font-weight: bold; color: #6b5236; margin-top: 12px; }
#arriba { position: sticky; top: 0; z-index: 3; }
header { background: #ffc52e; display: flex; align-items: center; gap: 8px; padding: 8px 12px; }
header h1 { flex: 1; font-size: 23px; min-width: 0; }
header h1 small { display: block; font-size: 13px; font-weight: normal; }
#conexion { font-size: 13px; font-weight: bold; color: #fff; background: #6b5236; border-radius: 14px; padding: 5px 10px; }
#conexion.bien { background: #2e7d32; }
#conexion.mal { background: #c13a1b; }
#listos { display: flex; gap: 8px; overflow-x: auto; background: #2e7d32; color: #fff; padding: 8px 12px; }
#listos:empty { display: none; }
#listos div { display: flex; align-items: center; gap: 8px; flex-shrink: 0; background: #fff; color: #2e7d32; border-radius: 14px; padding: 4px 4px 4px 12px; }
#listos button { background: #2e7d32; color: #fff; }
main { padding: 4px 12px; max-width: 900px; margin: 0 auto; }
.mesas { display: flex; flex-wrap: wrap; margin: -4px; }
.mesa { width: calc(25% - 8px); margin: 4px; }
.mesa { aspect-ratio: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px solid #e9d9b4; border-bottom-width: 5px; padding: 3px; overflow: hidden; word-break: break-word; }
.mesa b { font-size: 34px; line-height: 1.1; }
.mesa b.largo { font-size: 15px; }
.mesa span { font-size: 12px; font-weight: bold; }
.mesa.ocupada { background: #ffe08a; }
.mesa.cocina { background: #ffc52e; border-color: #7a4a22; }
.mesa.listo { background: #2e7d32; border-color: #2e7d32; color: #fff; }
.mesa.camino { border-color: #3a2614; }
.mesa.nueva { border-style: dashed; border-color: #7a4a22; background: none; }
.caja { display: block; width: 100%; text-align: left; background: #fffdf6; border-radius: 14px; padding: 12px; margin-top: 10px; }
.caja.falta { background: #fde0d6; border: 2px solid #c13a1b; }
.fila { display: flex; align-items: center; gap: 10px; }
.fila > .crece { flex: 1; min-width: 0; }
.cats { display: flex; gap: 8px; overflow-x: auto; }
.cats button { flex-shrink: 0; border-radius: 30px; font-weight: bold; }
.cats button.activa { background: #7a4a22; color: #fff6dc; }
.productos { display: flex; flex-wrap: wrap; margin: 10px -5px 0; }
.prod { width: calc(50% - 10px); margin: 5px; }
.prod { position: relative; min-height: 96px; display: flex; flex-direction: column; align-items: flex-start; justify-content: space-between; text-align: left; border: 2px solid #e9d9b4; border-bottom-width: 5px; }
.prod.elegido { background: #ffe08a; border-color: #7a4a22; }
.prod b { padding-right: 30px; }
.prod small { font-size: 12px; color: #6b5236; }
.prod .cant { position: absolute; top: 6px; right: 6px; background: #7a4a22; color: #fff; border-radius: 20px; min-width: 28px; padding: 3px 6px; text-align: center; font-weight: bold; }
#barra { position: fixed; left: 0; right: 0; bottom: 0; padding: 10px 12px; background: #fff6dc; z-index: 2; }
#barra:empty { display: none; }
.grande { display: flex; justify-content: space-between; align-items: center; width: 100%; min-height: 62px; font-size: 20px; font-weight: bold; background: #7a4a22; color: #fff6dc; margin-top: 8px; }
.verde { background: #2e7d32; color: #fff; }
.rojo { color: #c13a1b; font-weight: bold; }
.enlace { background: none; text-decoration: underline; color: #7a4a22; font-weight: bold; padding: 6px; }
#modal { display: none; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(31, 20, 10, 0.7); z-index: 10; overflow: auto; padding: 12px; }
.panel { background: #fffdf6; border-radius: 16px; padding: 14px; max-width: 620px; margin: 0 auto; }
.panel h2 { margin: 0; flex: 1; }
.linea { background: #fff6dc; border-radius: 14px; padding: 10px; margin-top: 10px; }
.redondo { width: 46px; border-radius: 30px; font-size: 24px; background: #fffdf6; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25); }
.opciones { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.opciones button { border: 2px solid #e9d9b4; border-radius: 30px; font-size: 15px; }
.opciones button.activa { background: #7a4a22; border-color: #7a4a22; color: #fff6dc; }
#aviso { display: none; position: fixed; left: 12px; right: 12px; bottom: 100px; z-index: 20; background: #2e7d32; color: #fff; font-weight: bold; text-align: center; border-radius: 12px; padding: 14px; }
#aviso.error { background: #c13a1b; }
@media (min-width: 620px) {
  .mesa { width: calc(16.666% - 8px); }
  .prod { width: calc(33.333% - 10px); }
}
</style>
</head>
<body>
<div id="arriba">
<header><h1><span id="titulo">Mesera</span><small id="atiende"></small></h1><button type="button" data-acc="nombre">Mi nombre</button><span id="conexion">Conectando</span></header>
<div id="listos"></div>
</div>
<main id="vista"></main>
<div id="barra"></div>
<div id="modal"></div>
<div id="aviso"></div>
<script>
/* Compatibilidad con Safari 9 / iOS 9. */
(function () {
  if (!window.fetch) window.fetch = function (url, options) {
    options = options || {};
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open(options.method || "GET", url, true);
      var headers = options.headers || {};
      Object.keys(headers).forEach(function (key) { xhr.setRequestHeader(key, headers[key]); });
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        var response = { ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, text: function () { return Promise.resolve(xhr.responseText); }, json: function () { try { return Promise.resolve(JSON.parse(xhr.responseText)); } catch (e) { return Promise.reject(e); } } };
        resolve(response);
      };
      xhr.onerror = function () { reject(new Error("Error de red")); };
      xhr.ontimeout = function () { reject(new Error("Tiempo agotado")); };
      if (options.signal) options.signal._xhr = xhr;
      xhr.send(options.body || null);
    });
  };
  if (!window.AbortController) window.AbortController = function () {
    this.signal = { _xhr: null };
    this.abort = function () { if (this.signal._xhr) this.signal._xhr.abort(); };
  };
  if (!window.createImageBitmap) window.createImageBitmap = function (file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };
  if (window.HTMLCanvasElement && !HTMLCanvasElement.prototype.toBlob) HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
    var data = atob(this.toDataURL(type || "image/png", quality).split(",")[1]);
    var bytes = new Uint8Array(data.length);
    for (var i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);
    callback(new Blob([bytes], { type: type || "image/png" }));
  };
})();
</script>
<script type="text/babel" data-presets="env">
(function () {
  "use strict";
  const URL_BASE = __URL__;
  const CLAVE = __CLAVE__;
  const NUM_MESAS = __MESAS__;
  const PARA_LLEVAR = __LLEVAR__;
  const HAY_DELIVERY = __DELIVERY__;
  const NOTAS = __NOTAS__;
  const LLEVAR = "Llevar · ";
  const DELIVERY = "Delivery · ";
  const PAGO = { efectivo: "Paga en efectivo", yape: "Paga con Yape al recibir", pagado: "Ya pagó (Yape)" };
  const ESTADO = { pendiente: "En espera", preparando: "Preparando", listo: "Listo", en_camino: "En camino", entregado: "Entregado" };

  let carta = __MENU__;
  let zonas = [];
  let pedidos = [];
  let cargado = false;
  let cambios = 0;
  let cargando = false;
  let mesaActiva = null;
  let provisional = false;
  let deliveryNuevo = null;
  let categoria = null;
  let enviando = false;
  let ventana = null; /* qué ventana está abierta */
  let formulario = null;
  let porAnular = null;
  let vistos = null; /* pedidos que ya estaban listos (para no repetir el timbre) */
  let audio = null;
  let tAviso = null;
  let ultimaVista = "";
  const borradores = leer("comandas-chomys:borradores", {});
  let nombre = leerTexto("comandas-chomys:mesera");

  /* ---------- Utilidades ---------- */
  function porId(id) { return document.getElementById(id); }
  function leerTexto(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function guardarTexto(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function leer(k, defecto) { try { return JSON.parse(localStorage.getItem(k)) || defecto; } catch (e) { return defecto; } }
  function limpio(t) {
    return String(t === null || t === undefined ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function soles(n) { return "S/ " + Number(n).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function hora(iso) { return new Date(iso).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", timeZone: "America/Lima" }); }
  function inicioHoy() {
    const d = new Date(Date.now() - 18000000);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + 18000000;
  }
  function boton(acc, valor, texto, clase, apagado) {
    return '<button type="button" data-acc="' + acc + '" data-v="' + limpio(valor) + '"' + (clase ? ' class="' + clase + '"' : "") + (apagado ? " disabled" : "") + ">" + texto + "</button>";
  }
  function abierto(p) { return !p.pagado && p.estado !== "anulado"; }
  function abiertosDe(mesa) { return pedidos.filter((p) => p.mesa === mesa && abierto(p)); }
  function esDelivery(m) { return m.indexOf(DELIVERY) === 0; }
  function esLlevar(m) { return m.indexOf("Llevar") === 0; }
  function total(lineas) { return lineas.reduce((t, l) => t + (l.precio === null ? 0 : l.precio * l.cantidad), 0); }
  function lineasDe(lista) { return lista.reduce((r, p) => r.concat(p.lineas || []), []); }
  function resumen(lineas) { return lineas.map((l) => l.cantidad + "× " + l.nombre).join(", "); }
  function soloBebidas(p) { return p.lineas.length > 0 && p.lineas.every((l) => l.cocina === false); }

  const CON_NUMERO = /^(?:Llevar|Delivery) · #(\d+)(?: · (.*))?$/;
  function numeroDe(m) { const r = CON_NUMERO.exec(m); return r ? Number(r[1]) : null; }
  function clienteDe(m) { const r = CON_NUMERO.exec(m); return r ? r[2] || "" : m.replace(LLEVAR, "").replace(DELIVERY, ""); }
  function armarMesa(prefijo, numero, cliente) {
    const c = (cliente || "").trim().slice(0, 30);
    return prefijo + "#" + numero + (c ? " · " + c : "");
  }
  function siguienteNumero(prefijo) {
    const hoy = inicioHoy();
    let mayor = 0;
    pedidos.forEach((p) => {
      if (p.mesa.indexOf(prefijo) !== 0 || (new Date(p.creado_en).getTime() < hoy && !abierto(p))) return;
      mayor = Math.max(mayor, numeroDe(p.mesa) || 0);
    });
    return mayor + 1;
  }
  function mesaConNombre(mesa, cliente) {
    const numero = numeroDe(mesa);
    if (numero === null) return mesa;
    const prefijo = esDelivery(mesa) ? DELIVERY : LLEVAR;
    const ocupado = provisional && pedidos.some((p) => p.mesa.indexOf(prefijo) === 0 && numeroDe(p.mesa) === numero);
    return armarMesa(prefijo, ocupado ? siguienteNumero(prefijo) : numero, cliente);
  }

  function deliveryVacio() {
    return { cliente: "", telefono: "", direccion: "", referencia: "", zona: "", envio: 0, pago: "efectivo", paga_con: null, repartidor: "", foto: null, salio_en: null, entregado_en: null };
  }
  function deliveryActivo() {
    const p = abiertosDe(mesaActiva).find((x) => x.delivery);
    return p ? p.delivery : deliveryNuevo;
  }
  function completos(d) {
    return !!(d && d.cliente.trim() && d.telefono.replace(/\D/g, "").length >= 6 && d.direccion.trim() && d.zona);
  }
  function lineaEnvio(d) {
    return { clave: "envio", nombre: "Envío · " + d.zona, precio: d.envio, cantidad: 1, nota: "", cocina: false };
  }

  /* ---------- Carta ---------- */
  function categorias() {
    return carta.filter((c) => c.visible !== false).map((c) => {
      const cocina = c.cocina === undefined || c.cocina === null ? c.id !== "bebidas" : c.cocina;
      const opciones = [];
      c.productos.filter((p) => p.visible !== false).forEach((p) => {
        if (p.variantes && p.variantes.length) {
          p.variantes.forEach((v) => opciones.push({ clave: p.id + ":" + v.nombre, categoria: c.id, nombre: v.nombre, precio: v.precio, disponible: p.disponible !== false && v.disponible !== false, cocina: cocina }));
        } else {
          opciones.push({ clave: p.id, categoria: c.id, nombre: p.nombre, detalle: p.incluye ? p.incluye.join(" · ") : "", precio: p.precio === undefined ? null : p.precio, disponible: p.disponible !== false, cocina: cocina });
        }
      });
      return { id: c.id, nombre: c.nombre, opciones: opciones };
    }).filter((c) => c.opciones.length > 0);
  }

  /* ---------- Borradores (pedido a medio anotar de cada mesa) ---------- */
  function borrador() { return borradores[mesaActiva] || { lineas: [], nota: "", cliente: clienteDe(mesaActiva) }; }
  function guardarBorrador(b) {
    borradores[mesaActiva] = b;
    guardarTexto("comandas-chomys:borradores", JSON.stringify(borradores));
  }
  function borrarBorrador(mesa) {
    delete borradores[mesa];
    guardarTexto("comandas-chomys:borradores", JSON.stringify(borradores));
  }
  function cambiarMesa(nueva) {
    if (nueva === mesaActiva) return;
    if (borradores[mesaActiva]) {
      borradores[nueva] = borradores[mesaActiva];
      borrarBorrador(mesaActiva);
    }
    mesaActiva = nueva;
  }

  /* ---------- Conexión con Supabase ---------- */
  async function pedir(ruta, opciones) {
    const o = opciones || {};
    const cabeceras = { apikey: CLAVE };
    if (CLAVE.indexOf("eyJ") === 0) cabeceras.Authorization = "Bearer " + CLAVE;
    if (o.json) {
      cabeceras["Content-Type"] = "application/json";
      cabeceras.Prefer = "return=representation";
    }
    if (o.tipo) cabeceras["Content-Type"] = o.tipo;
    const corte = new AbortController();
    const t = setTimeout(() => corte.abort(), 12000);
    try {
      const r = await fetch(URL_BASE + ruta, { method: o.metodo || "GET", headers: cabeceras, body: o.json ? JSON.stringify(o.json) : o.cuerpo, cache: "no-store", signal: corte.signal });
      if (!r.ok) throw new Error(String(r.status));
      return await r.json();
    } finally {
      clearTimeout(t);
    }
  }

  function conexion(texto, clase) {
    porId("conexion").textContent = texto;
    porId("conexion").className = clase;
  }

  async function cargar() {
    if (cargando) return;
    cargando = true;
    const antes = cambios;
    const hoy = new Date(inicioHoy()).toISOString();
    const filtro = '(pagado.eq.false,creado_en.gte."' + hoy + '",pagado_en.gte."' + hoy + '")';
    try {
      const datos = await pedir("/rest/v1/pedidos?select=*&order=numero.asc&limit=1000&or=" + encodeURIComponent(filtro));
      conexion("En vivo", "bien");
      if (antes === cambios) {
        pedidos = datos;
        cargado = true;
        avisarListos();
        dibujar();
      }
    } catch (e) {
      conexion("Sin señal", "mal");
    }
    cargando = false;
  }

  async function cargarCarta() {
    try {
      const filas = await pedir("/rest/v1/carta?select=categorias,zonas&id=eq.1");
      if (filas[0]) {
        carta = filas[0].categorias;
        zonas = filas[0].zonas || [];
        dibujar();
      }
    } catch (e) {}
  }

  async function crear(datos) {
    const filas = await pedir("/rest/v1/pedidos", { metodo: "POST", json: datos });
    cambios++;
    pedidos = pedidos.concat(filas);
  }

  async function actualizar(id, datos) {
    cambios++;
    const filas = await pedir("/rest/v1/pedidos?id=eq." + encodeURIComponent(id), { metodo: "PATCH", json: datos });
    cambios++;
    if (!filas.length) throw new Error("sin cambios");
    pedidos = pedidos.map((p) => (p.id === id ? filas[0] : p));
  }

  /* ---------- Avisos ---------- */
  function aviso(texto, error) {
    const a = porId("aviso");
    a.textContent = texto;
    a.className = error ? "error" : "";
    a.style.display = "block";
    clearTimeout(tAviso);
    tAviso = setTimeout(() => { a.style.display = "none"; }, 5000);
  }

  function timbre() {
    if (!audio) return;
    [784, 988, 1319, 784, 988, 1319].forEach((f, i) => {
      const o = audio.createOscillator();
      const g = audio.createGain();
      const t = audio.currentTime + 0.02 + i * 0.17;
      o.type = "square";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g);
      g.connect(audio.destination);
      o.start(t);
      o.stop(t + 0.2);
    });
  }

  function avisarListos() {
    const listos = pedidos.filter((p) => p.estado === "listo" && !p.delivery);
    if (vistos) {
      const nuevo = listos.find((p) => !vistos[p.id] && (!nombre || !p.mesera || p.mesera === nombre));
      if (nuevo) {
        timbre();
        aviso("¡" + nuevo.mesa + " listo para recoger!");
      }
    }
    vistos = {};
    listos.forEach((p) => { vistos[p.id] = true; });
  }

  /* ---------- Pantallas ---------- */
  function tarjetaMesa(mesa, corto) {
    const de = abiertosDe(mesa);
    const hay = (e) => de.some((p) => p.estado === e);
    let s = "libre";
    let texto = "Libre";
    if (hay("listo")) { s = "listo"; texto = "¡Listo!"; }
    else if (hay("en_camino")) { s = "camino"; texto = "En camino"; }
    else if (hay("pendiente") || hay("preparando")) { s = "cocina"; texto = "En cocina"; }
    else if (de.length) { s = "ocupada"; texto = "Atendida"; }
    const mia = nombre && de.some((p) => p.mesera === nombre);
    const d = de.find((p) => p.delivery);
    const t = total(lineasDe(de));
    return boton("mesa", mesa, "<b" + (corto ? ' class="largo"' : "") + ">" + limpio(corto || mesa.replace("Mesa ", "")) + "</b><span>" + texto + (mia ? " · tuya" : "") + "</span>" +
      (t > 0 ? "<span>" + soles(t) + "</span>" : "") + (esDelivery(mesa) && !completos(d && d.delivery) ? '<span class="rojo">SIN DATOS</span>' : ""), "mesa " + s);
  }

  function htmlMesas() {
    let h = '<h2>Elige la mesa</h2><div class="mesas">';
    for (let i = 1; i <= NUM_MESAS; i++) h += tarjetaMesa("Mesa " + i);
    h += "</div>";
    const nombres = (es) => Array.from(new Set(pedidos.filter((p) => abierto(p) && es(p.mesa)).map((p) => p.mesa)));
    if (PARA_LLEVAR) {
      h += '<h2>Para llevar</h2><div class="mesas">' + nombres(esLlevar).map((m) => tarjetaMesa(m, m.replace(LLEVAR, ""))).join("") +
        boton("nuevo", "llevar", "<span>+ Nuevo para llevar</span>", "mesa nueva") + "</div>";
    }
    if (HAY_DELIVERY) {
      h += '<h2>Delivery</h2><div class="mesas">' + nombres(esDelivery).map((m) => tarjetaMesa(m, m.replace(DELIVERY, ""))).join("") +
        boton("nuevo", "delivery", "<span>+ Nuevo delivery</span>", "mesa nueva") + "</div>";
    }
    return h;
  }

  function htmlPedido() {
    const enviados = abiertosDe(mesaActiva);
    const d = deliveryActivo();
    const b = borrador();
    let h = '<div class="fila" style="margin-top:10px">' + boton("volver", "", "← Mesas") + '<div class="crece" style="text-align:right">' +
      (enviados.length ? "Cuenta: <b>" + soles(total(lineasDe(enviados))) + "</b>" : "") + "</div></div>";
    if (d) {
      h += boton("datos", "", (completos(d) ? "" : '<span class="rojo">Faltan datos del cliente · toca para llenarlos</span><br>') +
        limpio([d.cliente, d.telefono].filter(Boolean).join(" · ")) + "<br>" + limpio(d.direccion) + (d.referencia ? " (" + limpio(d.referencia) + ")" : "") +
        (d.zona ? "<br>" + limpio(d.zona) + " · envío " + soles(d.envio) + " · " + PAGO[d.pago] : "") + "<br><u>Llenar o cambiar datos</u>", "caja" + (completos(d) ? "" : " falta"));
    }
    if (!d && esLlevar(mesaActiva) && numeroDe(mesaActiva) !== null) {
      h += '<div class="caja fila"><div class="crece">Cliente: <b>' + limpio(clienteDe(mesaActiva) || "sin nombre") + "</b></div>" + boton("cliente", "", "Cambiar nombre", "enlace") + "</div>";
    }
    if (enviados.length) {
      h += '<div class="caja"><b>Ya pedido</b>';
      enviados.forEach((p) => {
        h += '<div class="fila" style="margin-top:8px"><div class="crece">#' + limpio(p.numero) + " · " + hora(p.creado_en) + " · <b>" + limpio(ESTADO[p.estado] || p.estado) + "</b><br>" + limpio(resumen(p.lineas)) + "</div>" +
          (p.estado === "pendiente" || (p.estado === "entregado" && soloBebidas(p)) ? boton("anular", p.id, "Anular", "enlace rojo") : "") + "</div>";
      });
      h += "</div>";
    }
    const cats = categorias();
    const actual = cats.find((c) => c.id === categoria) || cats[0];
    h += '<h2>Agregar productos</h2><div class="cats">' + cats.map((c) => boton("categoria", c.id, limpio(c.nombre), c === actual ? "activa" : "")).join("") + '</div><div class="productos">';
    (actual ? actual.opciones : []).forEach((o) => {
      const n = b.lineas.reduce((t, l) => t + (l.clave === o.clave ? l.cantidad : 0), 0);
      h += boton("agregar", o.clave, "<b>" + limpio(o.nombre) + "</b>" + (o.detalle ? "<small>" + limpio(o.detalle) + "</small>" : "") +
        "<span>" + (!o.disponible ? "Agotado" : o.precio === null ? "Precio por confirmar" : soles(o.precio)) + "</span>" + (n ? '<span class="cant">' + n + "</span>" : ""),
        "prod" + (n ? " elegido" : ""), !o.disponible);
    });
    return h + "</div>";
  }

  function dibujar() {
    porId("titulo").textContent = mesaActiva || "Mesera";
    porId("atiende").textContent = nombre ? "Atiende: " + nombre : "";
    porId("listos").innerHTML = pedidos.filter((p) => p.estado === "listo" && !p.delivery).map((p) =>
      "<div><span><b>" + limpio(p.mesa) + "</b> · #" + limpio(p.numero) + "</span>" + boton("entregar", p.id, "Entregado") + "</div>").join("");
    const h = !cargado ? "<h2>Cargando…</h2>" : mesaActiva ? htmlPedido() : htmlMesas();
    /* Solo se redibuja si algo cambió, para no perder toques. */
    if (h !== ultimaVista) {
      ultimaVista = h;
      porId("vista").innerHTML = h;
    }
    const lineas = mesaActiva ? borrador().lineas : [];
    const cuantos = lineas.reduce((n, l) => n + l.cantidad, 0);
    porId("barra").innerHTML = cuantos ? boton("revisar", "", "<span>" + cuantos + " · Revisar y enviar</span><span>" + soles(total(lineas)) + "</span>", "grande") : "";
  }

  /* ---------- Ventanas (no se redibujan solas, para no borrar lo escrito) ---------- */
  function abrirVentana(tipo, titulo, contenido) {
    ventana = tipo;
    const m = porId("modal");
    const pos = m.scrollTop;
    m.innerHTML = '<div class="panel"><div class="fila"><h2>' + limpio(titulo) + "</h2>" + boton("cerrar", "", "Cerrar") + "</div>" + contenido + "</div>";
    m.style.display = "block";
    m.scrollTop = pos;
  }
  function cerrarVentana() {
    ventana = null;
    porId("modal").style.display = "none";
    porId("modal").innerHTML = "";
  }

  function revisar() {
    const b = borrador();
    const d = deliveryActivo();
    const llevar = esLlevar(mesaActiva) || esDelivery(mesaActiva);
    const soloCuenta = !llevar && b.lineas.length > 0 && !b.lineas.some((l) => l.cocina);
    let h = b.lineas.length ? "" : "<p>No hay productos.</p>";
    b.lineas.forEach((l, i) => {
      const rapidas = NOTAS[l.categoria] || NOTAS.otros || [];
      h += '<div class="linea"><div class="fila"><div class="crece"><b>' + limpio(l.nombre) + "</b><br>" + (l.precio === null ? "Precio por confirmar" : soles(l.precio * l.cantidad)) + "</div>" +
        boton("menos", i, "−", "redondo") + "<b>" + l.cantidad + "</b>" + boton("mas", i, "+", "redondo") + '</div><div class="opciones">' +
        rapidas.map((n, j) => boton("rapida", i + ":" + j, limpio(n), l.marcadas.indexOf(n) >= 0 ? "activa" : "")).join("") +
        '</div><input data-campo="otra" data-i="' + i + '" maxlength="80" placeholder="Otra nota…" value="' + limpio(l.otra) + '"></div>';
    });
    if (!soloCuenta) h += '<label>Nota para cocina (opcional)<textarea data-campo="nota" rows="2" maxlength="300">' + limpio(b.nota) + "</textarea></label>";
    if (!d && esLlevar(mesaActiva) && numeroDe(mesaActiva) !== null) {
      h += '<label>Nombre del cliente (opcional)<input data-campo="cliente" maxlength="30" value="' + limpio(b.cliente) + '"></label>';
    }
    if (!llevar && !soloCuenta && b.lineas.some((l) => !l.cocina)) h += "<p>Las bebidas se suman a la cuenta sin pasar por cocina.</p>";
    if (d && d.zona) h += "<p>Envío (" + limpio(d.zona) + "): " + soles(d.envio) + "</p>";
    if (d && !completos(d)) h += '<p class="rojo">Faltan datos del cliente. Complétalos antes de que salga el repartidor.</p>';
    h += boton("enviar", "", "<span>" + (enviando ? "Enviando…" : soloCuenta ? "Agregar a la cuenta" : "Enviar a cocina") + "</span><span>" + soles(total(b.lineas)) + "</span>", "grande verde", enviando || !b.lineas.length);
    abrirVentana("revisar", "Pedido · " + mesaActiva, h);
  }

  function pedirNombre() {
    abrirVentana("nombre", "¿Quién atiende?", '<label>Tu nombre<input id="c-nombre" maxlength="40" value="' + limpio(nombre) + '" placeholder="Ej.: Rosa"></label>' + boton("guardarnombre", "", "Guardar", "grande"));
  }

  function pedirCliente() {
    abrirVentana("cliente", "Para llevar #" + numeroDe(mesaActiva), '<label>Nombre del cliente<input id="c-cliente" maxlength="30" value="' + limpio(clienteDe(mesaActiva)) + '"></label>' + boton("guardarcliente", "", "Guardar", "grande"));
  }

  function campo(etiqueta, clave, max, tipo) {
    return "<label>" + etiqueta + '<input data-f="' + clave + '" maxlength="' + max + '" type="' + (tipo || "text") + '" value="' + limpio(formulario[clave]) + '"></label>';
  }

  function dibujarFormulario() {
    const f = formulario;
    const opciones = zonas.map((z) => boton("zona", z.id, limpio(z.nombre) + " · " + soles(z.precio), f.zonaId === z.id ? "activa" : "")).join("") +
      boton("zona", "otra", "Otro monto", f.zonaId === "otra" ? "activa" : "");
    let h = campo("Nombre del cliente", "cliente", 30) + campo("Teléfono", "telefono", 20, "tel") + campo("Dirección", "direccion", 140) + campo("Referencia", "referencia", 140) +
      '<label>Zona (costo de envío)</label><div class="opciones">' + opciones + "</div>";
    if (f.zonaId === "otra") h += campo("Costo de envío (S/)", "otroMonto", 7);
    h += '<label>¿Cómo paga?</label><div class="opciones">' + Object.keys(PAGO).map((k) => boton("pago", k, PAGO[k], f.pago === k ? "activa" : "")).join("") + "</div>";
    if (f.pago === "efectivo") h += campo("¿Con cuánto paga? (para el vuelto)", "pagaCon", 7);
    if (f.pago === "pagado") h += "<label>" + (f.foto ? "Captura adjunta ✓ (toca para cambiar)" : "Adjuntar captura del Yape") + '<input type="file" accept="image/*" data-campo="foto"></label>';
    h += boton("guardardatos", "", "Guardar datos", "grande");
    abrirVentana("datos", "Datos del cliente", h);
  }

  function abrirDatos() {
    const d = deliveryActivo();
    const zona = zonas.find((z) => z.nombre === d.zona);
    formulario = {
      cliente: d.cliente, telefono: d.telefono, direccion: d.direccion, referencia: d.referencia,
      zonaId: zona ? zona.id : d.zona ? "otra" : "",
      otroMonto: d.zona && !zona ? String(d.envio) : "",
      pago: d.pago, pagaCon: d.paga_con === null ? "" : String(d.paga_con), foto: d.foto
    };
    dibujarFormulario();
  }

  function monto(t) {
    const x = String(t).trim().replace(",", ".");
    return /^\d{1,4}(\.\d{1,2})?$/.test(x) ? Number(x) : null;
  }

  async function subirFoto(archivo) {
    try {
      const img = await createImageBitmap(archivo);
      const escala = Math.min(1, 1280 / Math.max(img.width, img.height));
      const lienzo = document.createElement("canvas");
      lienzo.width = Math.round(img.width * escala);
      lienzo.height = Math.round(img.height * escala);
      lienzo.getContext("2d").drawImage(img, 0, 0, lienzo.width, lienzo.height);
      const foto = await new Promise((ok) => lienzo.toBlob(ok, "image/jpeg", 0.7));
      const ruta = new Date().toISOString().slice(0, 10) + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 10) + ".jpg";
      await pedir("/storage/v1/object/yape/" + ruta, { metodo: "POST", cuerpo: foto, tipo: "image/jpeg" });
      formulario.foto = URL_BASE + "/storage/v1/object/public/yape/" + ruta;
      if (ventana === "datos") dibujarFormulario();
    } catch (e) {
      aviso("No se pudo subir la captura.", true);
    }
  }

  async function guardarDatos() {
    const f = formulario;
    const zona = zonas.find((z) => z.id === f.zonaId);
    const envio = zona ? zona.precio : f.zonaId === "otra" ? monto(f.otroMonto) : 0;
    if (envio === null) return aviso("Escribe el costo de envío (ej.: 5).", true);
    const d = Object.assign({}, deliveryActivo(), {
      cliente: f.cliente.trim(), telefono: f.telefono.trim(), direccion: f.direccion.trim(), referencia: f.referencia.trim(),
      zona: zona ? zona.nombre : f.zonaId === "otra" ? "Otra zona" : "", envio: envio, pago: f.pago,
      paga_con: f.pago === "efectivo" ? monto(f.pagaCon) : null, foto: f.pago === "efectivo" ? null : f.foto
    });
    cerrarVentana();
    const lista = abiertosDe(mesaActiva);
    const nueva = mesaConNombre(mesaActiva, d.cliente);
    if (!lista.length) {
      deliveryNuevo = d;
      cambiarMesa(nueva);
      return dibujar();
    }
    const conEnvio = lista.find((p) => p.lineas.some((l) => l.clave === "envio")) || (d.zona ? lista[0] : null);
    try {
      for (const p of lista) {
        const cambio = { mesa: nueva, delivery: Object.assign({}, d, {
          repartidor: p.delivery ? p.delivery.repartidor : "",
          salio_en: p.delivery ? p.delivery.salio_en : null,
          entregado_en: p.delivery ? p.delivery.entregado_en : null
        }) };
        if (conEnvio && p.id === conEnvio.id) {
          const sin = p.lineas.filter((l) => l.clave !== "envio");
          cambio.lineas = d.zona ? sin.concat(lineaEnvio(d)) : sin;
        }
        await actualizar(p.id, cambio);
      }
      cambiarMesa(nueva);
      aviso("Datos del cliente guardados");
    } catch (e) {
      aviso("No se pudieron guardar los datos. Revisa la conexión.", true);
    }
    dibujar();
  }

  async function renombrar(nueva) {
    for (const p of abiertosDe(mesaActiva)) await actualizar(p.id, { mesa: nueva });
    cambiarMesa(nueva);
  }

  async function enviar() {
    if (enviando || !borrador().lineas.length) return;
    enviando = true;
    revisar();
    let comidaEnviada = false;
    try {
      /* Lista al día antes de elegir número, por si otro aparato ya lo usó. */
      if (provisional) await cargar();
      const b = borrador();
      const d = deliveryActivo();
      const mesa = mesaConNombre(mesaActiva, d ? d.cliente : (b.cliente || "").trim() || clienteDe(mesaActiva));
      const enviados = abiertosDe(mesaActiva);
      if (mesa !== mesaActiva) {
        if (enviados.length) await renombrar(mesa);
        else cambiarMesa(mesa);
      }
      provisional = false;
      const llevar = esLlevar(mesa) || esDelivery(mesa);
      const aLinea = (l) => {
        const r = { clave: l.clave, nombre: l.nombre, precio: l.precio, cantidad: l.cantidad, nota: l.marcadas.concat(l.otra.trim()).filter(Boolean).join(", ") };
        if (!l.cocina) r.cocina = false;
        return r;
      };
      let deCocina = b.lineas.filter((l) => llevar || l.cocina).map(aLinea);
      const directas = b.lineas.filter((l) => !llevar && !l.cocina);
      const yaTieneEnvio = enviados.some((p) => p.lineas.some((l) => l.clave === "envio"));
      if (deCocina.length && d && d.zona && !yaTieneEnvio) deCocina = deCocina.concat(lineaEnvio(d));
      const mesera = nombre;
      const nota = b.nota.trim();
      if (deCocina.length) {
        await crear({ mesa: mesa, mesera: mesera, lineas: deCocina, nota: nota, delivery: d || null });
        comidaEnviada = true;
        /* Si fallan las bebidas, en el borrador quedan solo ellas. */
        guardarBorrador({ lineas: directas, nota: "", cliente: b.cliente });
      }
      if (directas.length) {
        await crear({ mesa: mesa, mesera: mesera, lineas: directas.map(aLinea), nota: deCocina.length ? "" : nota, estado: "entregado" });
      }
      borrarBorrador(mesa);
      cerrarVentana();
      aviso(deCocina.length ? "Pedido de " + mesa + " enviado a cocina" : "Bebidas sumadas a la cuenta de " + mesa);
      mesaActiva = null;
      deliveryNuevo = null;
    } catch (e) {
      cerrarVentana();
      aviso(comidaEnviada ? "La comida llegó a cocina, pero las bebidas no. Toca enviar otra vez." : "No se pudo enviar. Revisa la conexión e inténtalo otra vez.", true);
    }
    enviando = false;
    dibujar();
  }

  function agregar(clave) {
    let o = null;
    categorias().forEach((c) => c.opciones.forEach((x) => { if (x.clave === clave) o = x; }));
    if (!o || !o.disponible) return;
    const b = borrador();
    const igual = b.lineas.find((l) => l.clave === clave && !l.marcadas.length && !l.otra);
    if (igual) igual.cantidad = Math.min(igual.cantidad + 1, 99);
    else b.lineas.push({ clave: o.clave, categoria: o.categoria, nombre: o.nombre, precio: o.precio, cocina: o.cocina, cantidad: 1, marcadas: [], otra: "" });
    guardarBorrador(b);
  }

  /* ---------- Toques ---------- */
  document.body.addEventListener("click", async (e) => {
    /* El sonido solo se puede activar con un toque. */
    if (!audio && window.AudioContext) audio = new AudioContext();
    if (audio && audio.state === "suspended") audio.resume();
    const el = e.target.closest("[data-acc]");
    if (!el || el.disabled) return;
    const acc = el.getAttribute("data-acc");
    const v = el.getAttribute("data-v");
    if (acc === "mesa") {
      mesaActiva = v;
      provisional = false;
      deliveryNuevo = null;
      scrollTo(0, 0);
    } else if (acc === "nuevo") {
      const prefijo = v === "llevar" ? LLEVAR : DELIVERY;
      mesaActiva = armarMesa(prefijo, siguienteNumero(prefijo));
      provisional = true;
      deliveryNuevo = v === "delivery" ? deliveryVacio() : null;
      borrarBorrador(mesaActiva);
      scrollTo(0, 0);
    } else if (acc === "volver") {
      mesaActiva = null;
      deliveryNuevo = null;
    } else if (acc === "categoria") categoria = v;
    else if (acc === "agregar") agregar(v);
    else if (acc === "revisar") return revisar();
    else if (acc === "cerrar") cerrarVentana();
    else if (acc === "mas" || acc === "menos" || acc === "rapida") {
      const partes = v.split(":").map(Number);
      const b = borrador();
      const l = b.lineas[partes[0]];
      if (acc === "rapida") {
        const n = (NOTAS[l.categoria] || NOTAS.otros)[partes[1]];
        l.marcadas = l.marcadas.indexOf(n) >= 0 ? l.marcadas.filter((x) => x !== n) : l.marcadas.concat(n);
      } else l.cantidad = Math.min(l.cantidad + (acc === "mas" ? 1 : -1), 99);
      b.lineas = b.lineas.filter((x) => x.cantidad > 0);
      guardarBorrador(b);
      revisar();
    } else if (acc === "enviar") return enviar();
    else if (acc === "nombre") return pedirNombre();
    else if (acc === "guardarnombre") {
      nombre = porId("c-nombre").value.trim();
      guardarTexto("comandas-chomys:mesera", nombre);
      cerrarVentana();
    } else if (acc === "cliente") return pedirCliente();
    else if (acc === "guardarcliente") {
      const nueva = mesaConNombre(mesaActiva, porId("c-cliente").value);
      cerrarVentana();
      if (borradores[mesaActiva]) borradores[mesaActiva].cliente = clienteDe(nueva);
      try { await renombrar(nueva); } catch (err) { aviso("No se pudo guardar el nombre.", true); }
    } else if (acc === "datos") return abrirDatos();
    else if (acc === "zona") { formulario.zonaId = v; return dibujarFormulario(); }
    else if (acc === "pago") { formulario.pago = v; return dibujarFormulario(); }
    else if (acc === "guardardatos") return guardarDatos();
    else if (acc === "anular") {
      porAnular = v;
      const p = pedidos.find((x) => x.id === v);
      return abrirVentana("anular", "¿Anular #" + p.numero + "?", "<p>" + limpio(resumen(p.lineas)) + "</p>" + boton("sianular", "", "Sí, anular", "grande"));
    } else if (acc === "sianular") {
      cerrarVentana();
      try { await actualizar(porAnular, { estado: "anulado" }); aviso("Pedido anulado"); }
      catch (err) { aviso("No se pudo anular. Revisa la conexión.", true); }
    } else if (acc === "entregar") {
      el.disabled = true;
      try { await actualizar(v, { estado: "entregado" }); }
      catch (err) { el.disabled = false; aviso("No se pudo marcar. Revisa la conexión.", true); }
    }
    dibujar();
  });

  /* Lo que se escribe se guarda sin redibujar. */
  porId("modal").addEventListener("input", (e) => {
    const el = e.target;
    const f = el.getAttribute("data-f");
    if (f) { formulario[f] = el.value; return; }
    const c = el.getAttribute("data-campo");
    if (!c || c === "foto") return;
    const b = borrador();
    if (c === "otra") b.lineas[Number(el.getAttribute("data-i"))].otra = el.value;
    else b[c] = el.value;
    guardarBorrador(b);
  });
  porId("modal").addEventListener("change", (e) => {
    if (e.target.getAttribute("data-campo") === "foto" && e.target.files[0]) subirFoto(e.target.files[0]);
  });

  if (!URL_BASE || !CLAVE) {
    conexion("Falta configurar Supabase", "mal");
    return;
  }
  dibujar();
  cargar();
  cargarCarta();
  setInterval(cargar, 4000);
  setInterval(cargarCarta, 30000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { cargar(); cargarCarta(); }
  });
  if (!nombre) pedirNombre();
})();
</script>
<script>
/* Necesario para instalarla como app. */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
</script>
</body>
</html>`;

/** JSON seguro para escribir dentro de <script>. */
const js = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");

export function GET() {
  const valores: Record<string, string> = {
    __URL__: js((process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "")),
    __CLAVE__: js(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""),
    __MESAS__: js(ajustes.numeroMesas),
    __LLEVAR__: js(ajustes.paraLlevar),
    __DELIVERY__: js(ajustes.delivery),
    __NOTAS__: js(ajustes.notasRapidas),
    __MENU__: js(menu),
  };
  const html = PAGINA.replace(/__(URL|CLAVE|MESAS|LLEVAR|DELIVERY|NOTAS|MENU)__/g, (m) => valores[m]);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
