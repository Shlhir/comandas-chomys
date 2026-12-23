/**
 * CAJA PARA TABLET ANTIGUA (Chrome 93, Android 11) → https://comandas-chomys.vercel.app/caja-antigua.html
 *
 * Chrome 93 no entiende Tailwind 4 ni el JavaScript moderno de Next/React, así
 * que esta pantalla es una página suelta en HTML + JavaScript antiguo (ES5),
 * igual que la cocina del iPad (ipad.html). Hace lo mismo que /caja: cobrar
 * cuentas, anular pedidos, cuadre de delivery y ventas del día. Lee y cambia la
 * misma tabla `pedidos` de Supabase, preguntando cada 5 segundos.
 *
 * Al editar el script de abajo: nada de const, let, =>, fetch, Map, ?. ni
 * comillas ` (ni ${ ) dentro de la página.
 */
import { ajustes } from "@/data/ajustes";

export const dynamic = "force-static";

const PAGINA = String.raw`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Caja Chomy's</title>
<link rel="manifest" href="/caja.webmanifest">
<meta name="theme-color" content="#FFC52E">
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #fff6dc; color: #3a2614; font-family: Roboto, Arial, Helvetica, sans-serif; line-height: 1.35; padding-bottom: 40px; }
button { font-family: inherit; border: 0; cursor: pointer; }
button:disabled { opacity: 0.5; }
b { font-weight: bold; }
.suave { color: #6b5236; }
.rojo { color: #c13a1b; }
.chico { font-size: 13px; }
.der { text-align: right; }
.cif { font-variant-numeric: tabular-nums; }

header { background: #5c3517; color: #fff6dc; padding: 10px 14px; display: flex; align-items: center; }
header h1 { font-size: 26px; color: #ffc52e; margin-right: 14px; }
#porcobrar { flex: 1; font-size: 17px; font-weight: bold; }
#conexion { font-size: 14px; font-weight: bold; padding: 5px 10px; border-radius: 14px; background: #6b5236; }
#conexion.bien { background: #2e7d32; }
#conexion.mal { background: #c13a1b; }

#tabs { display: flex; margin: 12px 12px 0; background: #fffdf6; border-radius: 16px; padding: 4px; }
#tabs button { flex: 1; min-height: 48px; border-radius: 12px; background: none; color: #6b5236; font-size: 17px; font-weight: bold; }
#tabs button.activa { background: #7a4a22; color: #fff6dc; }

#vista { padding: 12px; max-width: 1100px; margin: 0 auto; }
.vacio { text-align: center; color: #6b5236; padding: 40px 10px; font-size: 18px; }

.lista { display: flex; flex-wrap: wrap; margin: 0 -6px; }
.item { width: 100%; padding: 6px; }
@media (min-width: 700px) { .item { width: 50%; } }
@media (min-width: 1000px) { .item { width: 33.3333%; } }

.cuenta { display: block; width: 100%; text-align: left; background: #fffdf6; border: 2px solid #e9d9b4; border-bottom-width: 6px; border-radius: 22px; padding: 14px; color: #3a2614; }
.cuenta:active { border-bottom-width: 2px; margin-top: 4px; }
.cuenta .fila { display: flex; align-items: flex-start; }
.cuenta .mesa { flex: 1; min-width: 0; margin-right: 12px; font-size: 24px; font-weight: bold; color: #5c3517; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cuenta .monto { font-size: 21px; font-weight: bold; }
.cuenta .sub { font-size: 14px; color: #6b5236; margin-top: 3px; }
.chips { margin-top: 8px; }
.chip { display: inline-block; font-size: 12px; font-weight: bold; border-radius: 12px; padding: 2px 9px; margin: 0 6px 4px 0; background: #fff6dc; }
.chip.cocina { background: #ffc52e; }
.chip.camino { background: #3a2614; color: #fff6dc; }
.chip.alerta { background: #fde0d6; color: #c13a1b; }
.est-pendiente { background: #ffc52e; color: #3a2614; }
.est-preparando { background: #7a4a22; color: #fff6dc; }
.est-listo { background: #2e7d32; color: #fff; }
.est-en_camino { background: #3a2614; color: #fff6dc; }
.est-entregado { background: #d9f0d4; color: #2e7d32; }
.est-anulado { background: #fde0d6; color: #c13a1b; text-decoration: line-through; }

.tarjeta { background: #fffdf6; border-radius: 22px; padding: 16px; margin-bottom: 14px; }
.tarjeta h2 { font-size: 22px; color: #5c3517; margin-bottom: 8px; }
.datos { display: flex; flex-wrap: wrap; margin: 0 -4px; }
.dato { width: 50%; padding: 4px; }
@media (min-width: 800px) { .dato { width: 25%; } }
.dato div { background: #fff6dc; border-radius: 14px; padding: 8px 10px; height: 100%; }
.dato.fuerte div { background: #ffc52e; }
.dato small { display: block; font-size: 12px; font-weight: bold; color: #6b5236; }
.dato strong { font-size: 19px; }
.fila-d { display: flex; align-items: center; padding: 9px 0; border-top: 1px solid #e9d9b4; }
.fila-d:first-child { border-top: 0; }
.fila-d .ico { width: 46px; height: 46px; border-radius: 10px; background: #fff6dc; margin-right: 10px; overflow: hidden; flex: none; text-align: center; line-height: 46px; font-size: 20px; }
.fila-d .ico img { width: 46px; height: 46px; object-fit: cover; display: block; }
.fila-d .txt { flex: 1; min-width: 0; font-size: 15px; }
.fila-d .txt p { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fila-d .num { text-align: right; }
.enlace { background: none; color: #7a4a22; text-decoration: underline; font-size: 15px; font-weight: bold; padding: 8px 4px; }

.grande { background: #5c3517; color: #fff6dc; border-radius: 22px; padding: 18px; margin-bottom: 14px; }
.grande small { opacity: 0.85; font-size: 14px; display: block; }
.grande .cifra { font-size: 44px; font-weight: bold; color: #ffc52e; }
.barra { height: 10px; border-radius: 5px; background: #e9d9b4; margin-top: 4px; }
.barra div { height: 10px; border-radius: 5px; background: #7a4a22; }
.dos { display: flex; flex-wrap: wrap; margin: 0 -7px; }
.dos > div { width: 100%; padding: 0 7px; }
@media (min-width: 800px) { .dos > div { width: 50%; } }
.metodo-fila { margin-bottom: 12px; }
.metodo-fila .t { display: flex; justify-content: space-between; font-size: 15px; }
table { width: 100%; border-collapse: collapse; text-align: left; }
th { font-size: 12px; text-transform: uppercase; color: #6b5236; padding: 6px 4px; }
td { padding: 8px 4px; border-top: 1px solid #e9d9b4; font-size: 16px; }
tfoot th { font-size: 18px; text-transform: none; color: #3a2614; border-top: 2px solid #3a2614; padding-top: 10px; }
tfoot td { border-top: 2px solid #3a2614; font-size: 24px; font-weight: bold; padding-top: 10px; }
.tarjeta table td { font-size: 15px; }

#modal { display: none; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(31,20,10,0.65); z-index: 20; padding: 10px; }
.panel { background: #fffdf6; max-width: 720px; height: 100%; margin: 0 auto; border-radius: 20px; display: flex; flex-direction: column; overflow: hidden; }
.pcab { display: flex; align-items: center; padding: 12px 16px; border-bottom: 2px solid #e9d9b4; }
.pcab h2 { flex: 1; font-size: 22px; color: #5c3517; }
.cerrar { background: #eadfce; color: #3a2614; border-radius: 12px; font-size: 16px; font-weight: bold; padding: 10px 16px; }
.pcuerpo { flex: 1; min-height: 0; overflow: auto; padding: 14px 16px; -webkit-overflow-scrolling: touch; }
.ppie { padding: 12px 16px; border-top: 2px solid #e9d9b4; background: #fff6dc; }
.ppie p.t { font-size: 14px; font-weight: bold; color: #6b5236; margin-bottom: 6px; }
.metodos { display: flex; flex-wrap: wrap; margin: 0 -4px; }
.metodos button { width: 25%; padding: 0 4px; background: none; }
.metodos button span { display: block; min-height: 50px; line-height: 46px; border-radius: 12px; border: 2px solid #e9d9b4; background: #fff; color: #3a2614; font-size: 17px; font-weight: bold; text-align: center; }
.metodos button.elegido span { background: #7a4a22; border-color: #7a4a22; color: #fff6dc; }
@media (max-width: 600px) { .metodos button { width: 50%; margin-bottom: 6px; } }
#cobrar { display: flex; justify-content: space-between; align-items: center; width: 100%; height: 64px; margin-top: 10px; border-radius: 16px; background: #2e7d32; color: #fff; font-size: 19px; font-weight: bold; padding: 0 20px; }
.aviso-cocina { margin-top: 8px; color: #c13a1b; font-size: 14px; }
.deliv { display: flex; background: #fff6dc; border-radius: 16px; padding: 10px; margin-bottom: 14px; font-size: 15px; }
.deliv img { width: 80px; height: 96px; object-fit: cover; border-radius: 10px; margin-right: 12px; display: block; }
.alerta-precio { margin-top: 10px; background: #fde0d6; color: #c13a1b; border-radius: 12px; padding: 8px 12px; font-size: 14px; }
.verped { display: block; width: 100%; text-align: left; margin-top: 18px; background: #fff6dc; border-radius: 14px; padding: 12px 14px; font-size: 16px; font-weight: bold; color: #6b5236; }
.ped { display: flex; align-items: center; padding: 8px 6px; border-top: 1px solid #e9d9b4; font-size: 15px; background: #fff6dc; }
.ped .chip { margin: 0 0 0 8px; }
.ped .acc { margin-left: auto; }
.ped .acc button { background: none; color: #c13a1b; font-size: 15px; font-weight: bold; padding: 10px 8px; }
.ped .acc button.si { background: #c13a1b; color: #fff; border-radius: 10px; padding: 10px 14px; }
.ped .acc button.no { color: #3a2614; }

#aviso { display: none; position: fixed; top: 10px; left: 50%; width: 90%; max-width: 480px; margin-left: -45%; z-index: 40; background: #2e7d32; color: #fff; font-weight: bold; font-size: 17px; text-align: center; padding: 14px; border-radius: 14px; }
#aviso.error { background: #c13a1b; }
@media (min-width: 540px) { #aviso { margin-left: -240px; } }
</style>
</head>
<body>
<header><h1>Caja</h1><div id="porcobrar">Por cobrar: S/ 0.00</div><div id="conexion">Conectando</div></header>
<div id="tabs">
<button type="button" data-acc="vista" data-vista="cuentas" id="tab-cuentas" class="activa">Cuentas</button>
<button type="button" data-acc="vista" data-vista="delivery" id="tab-delivery">Delivery</button>
<button type="button" data-acc="vista" data-vista="ventas" id="tab-ventas">Ventas</button>
</div>
<div id="vista"><p class="vacio">Cargando…</p></div>
<div id="modal"></div>
<div id="aviso"></div>
<script>
(function () {
  var URL_BASE = __URL__;
  var CLAVE = __CLAVE__;
  var PAGOS = __PAGOS__;
  var HAY_DELIVERY = __DELIVERY__;
  var PREFIJO_DELIVERY = "Delivery · ";
  var CLAVE_ENVIO = "envio";
  var TEXTO_PAGO = { pagado: "Ya pagó (Yape)", yape: "Paga con Yape al recibir", efectivo: "Paga en efectivo" };
  var TEXTO_ETAPA = { cocina: "En cocina", listo: "Listo para salir", en_camino: "En camino", entregado: "Entregado" };
  var TEXTO_ESTADO = { pendiente: "En espera", preparando: "Preparando", listo: "Listo", en_camino: "En camino", entregado: "Entregado", anulado: "Anulado" };

  var pedidos = [];
  var cargado = false;
  var vista = "cuentas";
  var mesaAbierta = null;
  var metodo = null;
  var porAnular = null;
  var verPedidos = false;
  var cobrando = false;
  var cambios = 0;
  var cargando = false;
  var ultimaVista = "";
  var ultimoModal = "";
  var tAviso = null;

  function porId(id) { return document.getElementById(id); }

  function limpio(t) {
    if (t === null || t === undefined) t = "";
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function soles(n) {
    var s = (Math.round(n * 100) / 100).toFixed(2);
    var p = s.split(".");
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return "S/ " + p[0] + "." + p[1];
  }

  /* Acepta fechas con microsegundos (2026-12-22T18:00:00.123456+00:00). */
  function fecha(texto) {
    return new Date(String(texto).replace(/(\.\d{3})\d+/, "$1")).getTime();
  }

  /* Hora de Lima (UTC-5) como "02:15 p. m.". */
  function hora(iso) {
    var d = new Date(fecha(iso) - 18000000);
    var h = d.getUTCHours();
    var m = d.getUTCMinutes();
    var suf = h >= 12 ? "p. m." : "a. m.";
    h = h % 12;
    if (h === 0) h = 12;
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m + " " + suf;
  }

  /* Medianoche de hoy en Lima (UTC-5). */
  function inicioHoyMs() {
    var d = new Date(Date.now() - 18000000);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + 18000000;
  }

  function esDelivery(mesa) { return String(mesa).indexOf(PREFIJO_DELIVERY) === 0; }

  function sinPrecio(l) { return l.precio === null || l.precio === undefined; }

  function lineasDe(lista) {
    var r = [];
    for (var i = 0; i < lista.length; i++) {
      var ls = lista[i].lineas || [];
      for (var j = 0; j < ls.length; j++) r.push(ls[j]);
    }
    return r;
  }

  function totalLineas(ls) {
    var t = 0;
    var s = 0;
    for (var i = 0; i < ls.length; i++) {
      if (sinPrecio(ls[i])) s += ls[i].cantidad;
      else t += ls[i].precio * ls[i].cantidad;
    }
    return { total: t, sinPrecio: s };
  }

  /* Junta líneas iguales: "1/4 de pollo" x2 + x1 = x3. */
  function agrupar(ls) {
    var orden = [];
    var mapa = {};
    for (var i = 0; i < ls.length; i++) {
      var l = ls[i];
      var k = "k" + l.clave + "|" + (sinPrecio(l) ? "null" : l.precio);
      var a = mapa[k];
      if (a) a.cantidad += l.cantidad;
      else {
        a = { nombre: l.nombre, precio: sinPrecio(l) ? null : l.precio, cantidad: l.cantidad };
        mapa[k] = a;
        orden.push(a);
      }
    }
    return orden;
  }

  function mezclar(a, b) {
    var r = {};
    var k;
    for (k in a) if (a.hasOwnProperty(k)) r[k] = a[k];
    for (k in b) if (b.hasOwnProperty(k)) r[k] = b[k];
    return r;
  }

  function enCocinaP(p) { return p.estado === "pendiente" || p.estado === "preparando"; }

  /* Cuentas abiertas: pedidos sin pagar ni anular, juntos por mesa. */
  function armarCuentas() {
    var orden = [];
    var mapa = {};
    for (var i = 0; i < pedidos.length; i++) {
      var p = pedidos[i];
      if (p.pagado || p.estado === "anulado") continue;
      var k = "m" + p.mesa;
      if (!mapa[k]) {
        mapa[k] = { mesa: p.mesa, pedidos: [] };
        orden.push(mapa[k]);
      }
      mapa[k].pedidos.push(p);
    }
    for (var c = 0; c < orden.length; c++) {
      var t = totalLineas(lineasDe(orden[c].pedidos));
      orden[c].total = t.total;
      orden[c].sinPrecio = t.sinPrecio;
    }
    orden.sort(function (a, b) { return a.pedidos[0].numero - b.pedidos[0].numero; });
    return orden;
  }

  function etapaDe(lista) {
    var i;
    for (i = 0; i < lista.length; i++) if (enCocinaP(lista[i])) return "cocina";
    for (i = 0; i < lista.length; i++) if (lista[i].estado === "listo") return "listo";
    for (i = 0; i < lista.length; i++) if (lista[i].estado === "en_camino") return "en_camino";
    return "entregado";
  }

  /* Deliverys abiertos y de hoy, juntos por cliente (para el cuadre). */
  function armarCuentasDelivery() {
    var hoy = inicioHoyMs();
    var orden = [];
    var mapa = {};
    for (var i = 0; i < pedidos.length; i++) {
      var p = pedidos[i];
      if (!esDelivery(p.mesa) || !p.delivery || p.estado === "anulado") continue;
      var deHoy = fecha(p.creado_en) >= hoy;
      if (p.pagado && !deHoy) continue;
      var k = "m" + p.mesa;
      if (!mapa[k]) {
        mapa[k] = { mesa: p.mesa, pedidos: [] };
        orden.push(mapa[k]);
      }
      mapa[k].pedidos.push(p);
    }
    for (var c = 0; c < orden.length; c++) {
      var cu = orden[c];
      var ultimo = cu.pedidos[0];
      var todoPagado = true;
      for (var j = 0; j < cu.pedidos.length; j++) {
        if (String(cu.pedidos[j].actualizado_en) > String(ultimo.actualizado_en)) ultimo = cu.pedidos[j];
        if (!cu.pedidos[j].pagado) todoPagado = false;
      }
      cu.delivery = mezclar(cu.pedidos[0].delivery, ultimo.delivery);
      cu.etapa = etapaDe(cu.pedidos);
      cu.total = totalLineas(lineasDe(cu.pedidos)).total;
      cu.pagado = todoPagado;
    }
    orden.sort(function (a, b) { return a.pedidos[0].numero - b.pedidos[0].numero; });
    return orden;
  }

  function deliveryDeCuenta(lista) {
    var i;
    for (i = lista.length - 1; i >= 0; i--) if (lista[i].delivery) return lista[i].delivery;
    return null;
  }

  function primerDelivery(lista) {
    for (var i = 0; i < lista.length; i++) if (lista[i].delivery) return lista[i].delivery;
    return null;
  }

  /* ---------- Pantalla: cuentas ---------- */
  function htmlCuentas(cuentas) {
    if (!cuentas.length) return '<p class="vacio">No hay cuentas abiertas.</p>';
    var h = '<div class="lista">';
    for (var i = 0; i < cuentas.length; i++) {
      var c = cuentas[i];
      var enCocina = 0;
      var enCamino = false;
      var meseras = [];
      for (var j = 0; j < c.pedidos.length; j++) {
        var p = c.pedidos[j];
        if (enCocinaP(p)) enCocina++;
        if (p.estado === "en_camino") enCamino = true;
        if (p.mesera && meseras.indexOf(p.mesera) < 0) meseras.push(p.mesera);
      }
      var d = primerDelivery(c.pedidos);
      h += '<div class="item"><button type="button" class="cuenta" data-acc="abrir" data-mesa="' + limpio(c.mesa) + '">' +
        '<span class="fila"><span class="mesa">' + limpio(c.mesa) + '</span><span class="monto cif">' + soles(c.total) + '</span></span>' +
        '<div class="sub">' + (c.pedidos.length === 1 ? "1 pedido" : c.pedidos.length + " pedidos") + " · desde " + hora(c.pedidos[0].creado_en) +
        (meseras.length ? " · " + limpio(meseras.join(", ")) : "") + '</div><div class="chips">';
      if (enCocina > 0) h += '<span class="chip cocina">' + enCocina + " en cocina</span>";
      if (enCamino) h += '<span class="chip camino">En camino' + (d && d.repartidor ? " · " + limpio(d.repartidor) : "") + "</span>";
      if (d) {
        h += '<span class="chip">' + (d.pago === "efectivo" ? "Efectivo" : d.pago === "yape" ? "Yape al recibir" : "Ya pagó Yape") + (d.foto ? " · con foto" : "") + "</span>";
      }
      if (c.sinPrecio > 0) h += '<span class="chip alerta">' + c.sinPrecio + " sin precio</span>";
      h += "</div></button></div>";
    }
    return h + "</div>";
  }

  /* ---------- Pantalla: delivery ---------- */
  function htmlDelivery() {
    var cuentas = armarCuentasDelivery();
    if (!cuentas.length) return '<p class="vacio">Todavía no hay deliverys hoy.</p>';
    var orden = [];
    var mapa = {};
    for (var i = 0; i < cuentas.length; i++) {
      var c = cuentas[i];
      var nombre = c.delivery.repartidor || "Sin repartidor todavía";
      var k = "r" + nombre;
      var r = mapa[k];
      if (!r) {
        r = { repartidor: nombre, cuentas: [], porEntregar: 0, recibido: 0, yape: 0, yapeSinFoto: 0, envios: 0 };
        mapa[k] = r;
        orden.push(r);
      }
      r.cuentas.push(c);
      r.envios += c.delivery.envio || 0;
      if (c.delivery.pago === "efectivo") {
        if (c.pagado) r.recibido += c.total;
        else if (c.etapa === "en_camino" || c.etapa === "entregado") r.porEntregar += c.total;
      } else {
        r.yape += c.total;
        if (!c.delivery.foto) r.yapeSinFoto += 1;
      }
    }
    var h = "";
    for (var n = 0; n < orden.length; n++) {
      var x = orden[n];
      h += '<div class="tarjeta"><h2>🛵 ' + limpio(x.repartidor) + '</h2><div class="datos">' +
        dato("Efectivo por entregar", soles(x.porEntregar), "", x.porEntregar > 0) +
        dato("Efectivo ya recibido", soles(x.recibido), "", false) +
        dato("Por Yape", soles(x.yape), x.yapeSinFoto ? x.yapeSinFoto + " sin foto" : "", false) +
        dato("Envíos", soles(x.envios), x.cuentas.length + " delivery(s)", false) + "</div><div>";
      for (var j = 0; j < x.cuentas.length; j++) {
        var cu = x.cuentas[j];
        var d = cu.delivery;
        h += '<div class="fila-d"><div class="ico">' +
          (d.foto ? '<img src="' + limpio(d.foto) + '" alt="">' : d.pago === "efectivo" ? "💵" : "📷") + '</div>' +
          '<div class="txt"><p><b>' + limpio(cu.mesa.replace(PREFIJO_DELIVERY, "")) + '</b></p><p class="suave">' +
          TEXTO_ETAPA[cu.etapa] + " · " + limpio(TEXTO_PAGO[d.pago] || d.pago) + '</p></div><div class="num"><b class="cif">' + soles(cu.total) + "</b>";
        if (cu.pagado) h += '<p class="chico" style="color:#2e7d32;font-weight:bold">Cobrado</p>';
        else h += '<br><button type="button" class="enlace" data-acc="abrir" data-mesa="' + limpio(cu.mesa) + '">' + (d.pago === "efectivo" ? "Recibir efectivo" : "Cobrar") + "</button>";
        h += "</div></div>";
      }
      h += "</div></div>";
    }
    return h;
  }

  function dato(titulo, valor, nota, fuerte) {
    return '<div class="dato' + (fuerte ? " fuerte" : "") + '"><div><small>' + limpio(titulo) + "</small><strong class=\"cif\">" + valor + "</strong>" +
      (nota ? '<small>' + limpio(nota) + "</small>" : "") + "</div></div>";
  }

  /* ---------- Pantalla: ventas de hoy ---------- */
  function htmlVentas() {
    var hoy = inicioHoyMs();
    var pagados = [];
    var anulados = 0;
    var i;
    for (i = 0; i < pedidos.length; i++) {
      var p = pedidos[i];
      if (p.pagado && p.estado !== "anulado" && p.pagado_en && fecha(p.pagado_en) >= hoy) pagados.push(p);
      if (p.estado === "anulado" && fecha(p.creado_en) >= hoy) anulados++;
    }
    /* Un cobro = todos los pedidos de una mesa pagados en el mismo momento. */
    var cobros = [];
    var mapaCobros = {};
    for (i = 0; i < pagados.length; i++) {
      var q = pagados[i];
      var k = "c" + q.mesa + "|" + q.pagado_en;
      var c = mapaCobros[k];
      if (!c) {
        c = { mesa: q.mesa, metodo: (q.metodo_pago === null || q.metodo_pago === undefined) ? "—" : q.metodo_pago, en: q.pagado_en, pedidos: [] };
        mapaCobros[k] = c;
        cobros.push(c);
      }
      c.pedidos.push(q);
    }
    if (!cobros.length) return '<p class="vacio">Todavía no hay cobros hoy.</p>';
    for (i = 0; i < cobros.length; i++) cobros[i].total = totalLineas(lineasDe(cobros[i].pedidos)).total;
    cobros.sort(function (a, b) { return fecha(b.en) - fecha(a.en); });

    var metodos = [];
    var mapaM = {};
    var dCuentas = 0;
    var dTotal = 0;
    for (i = 0; i < cobros.length; i++) {
      var km = "m" + cobros[i].metodo;
      if (!mapaM[km]) {
        mapaM[km] = { metodo: cobros[i].metodo, monto: 0 };
        metodos.push(mapaM[km]);
      }
      mapaM[km].monto += cobros[i].total;
      if (esDelivery(cobros[i].mesa)) {
        dCuentas++;
        dTotal += cobros[i].total;
      }
    }
    metodos.sort(function (a, b) { return b.monto - a.monto; });
    var maximo = 1;
    for (i = 0; i < metodos.length; i++) if (metodos[i].monto > maximo) maximo = metodos[i].monto;

    var lineas = lineasDe(pagados);
    var tot = totalLineas(lineas);
    var productos = agrupar(lineas).sort(function (a, b) { return b.cantidad - a.cantidad; });
    var envios = 0;
    for (i = 0; i < lineas.length; i++) if (lineas[i].clave === CLAVE_ENVIO) envios += (sinPrecio(lineas[i]) ? 0 : lineas[i].precio) * lineas[i].cantidad;

    var h = '<div class="grande"><small>Vendido hoy</small><div class="cifra cif">' + soles(tot.total) + "</div><small>" + cobros.length +
      (cobros.length === 1 ? " cuenta cobrada" : " cuentas cobradas") + (anulados > 0 ? " · " + anulados + " pedido(s) anulado(s)" : "") + "</small>";
    if (dCuentas > 0) h += "<small>Delivery: " + dCuentas + " pedido(s) · " + soles(dTotal) + " (envíos " + soles(envios) + ")</small>";
    if (tot.sinPrecio > 0) h += '<small style="color:#ffe08a">No incluye ' + tot.sinPrecio + " producto(s) sin precio en el sistema.</small>";
    h += '</div><div class="dos"><div><div class="tarjeta"><h2>Por forma de pago</h2>';
    for (i = 0; i < metodos.length; i++) {
      h += '<div class="metodo-fila"><div class="t"><b>' + limpio(metodos[i].metodo) + '</b><span class="cif">' + soles(metodos[i].monto) +
        '</span></div><div class="barra"><div style="width:' + Math.round((metodos[i].monto / maximo) * 100) + '%"></div></div></div>';
    }
    h += '</div></div><div><div class="tarjeta"><h2>Lo más vendido</h2><table><tbody>';
    for (i = 0; i < productos.length && i < 8; i++) {
      h += "<tr><td>" + limpio(productos[i].nombre) + '</td><td class="der cif"><b>' + productos[i].cantidad + "</b></td></tr>";
    }
    h += '</tbody></table></div></div></div><div class="tarjeta"><h2>Cobros</h2><table><thead><tr><th>Hora</th><th>Mesa</th><th>Pago</th><th class="der">Monto</th></tr></thead><tbody>';
    for (i = 0; i < cobros.length; i++) {
      h += '<tr><td class="cif">' + hora(cobros[i].en) + "</td><td>" + limpio(cobros[i].mesa) + "</td><td>" + limpio(cobros[i].metodo) +
        '</td><td class="der cif"><b>' + soles(cobros[i].total) + "</b></td></tr>";
    }
    return h + "</tbody></table></div>";
  }

  /* ---------- Cuenta abierta (ventana para cobrar) ---------- */
  function htmlModal(c) {
    var d = deliveryDeCuenta(c.pedidos);
    var lineas = agrupar(lineasDe(c.pedidos));
    var enCocina = false;
    var i;
    for (i = 0; i < c.pedidos.length; i++) if (enCocinaP(c.pedidos[i])) enCocina = true;

    var h = '<div class="panel"><div class="pcab"><h2>Cuenta · ' + limpio(c.mesa) + '</h2><button type="button" class="cerrar" data-acc="cerrar">Cerrar</button></div><div class="pcuerpo" id="pcuerpo">';
    if (d) {
      h += '<div class="deliv">' + (d.foto ? '<a href="' + limpio(d.foto) + '" target="_blank"><img src="' + limpio(d.foto) + '" alt="Foto del Yape"></a>' : "") + "<div>" +
        "<p><b>" + limpio(d.cliente || "Sin nombre") + "</b>" + (d.telefono ? " · " + limpio(d.telefono) : "") + "</p>" +
        (d.direccion ? '<p class="suave">' + limpio(d.direccion) + "</p>" : "") +
        "<p>" + limpio(TEXTO_PAGO[d.pago] || d.pago) + (d.repartidor ? " · Repartidor: " + limpio(d.repartidor) : "") + "</p>" +
        (d.pago !== "efectivo" && !d.foto ? '<p class="rojo"><b>Sin foto del Yape todavía.</b></p>' : "") +
        (d.pago !== "efectivo" ? '<p class="chico suave">Confirma en el Yape del local que el pago llegó.</p>' : "") + "</div></div>";
    }
    h += "<table><thead><tr><th>Cant.</th><th>Producto</th><th class=\"der\">Importe</th></tr></thead><tbody>";
    for (i = 0; i < lineas.length; i++) {
      var l = lineas[i];
      h += '<tr><td class="cif"><b>' + l.cantidad + "</b></td><td>" + limpio(l.nombre) + '</td><td class="der cif">' +
        (l.precio === null ? '<span class="rojo">Sin precio</span>' : soles(l.precio * l.cantidad)) + "</td></tr>";
    }
    h += '</tbody><tfoot><tr><th colspan="2">Total</th><td class="der cif">' + soles(c.total) + "</td></tr></tfoot></table>";
    if (c.sinPrecio > 0) h += '<p class="alerta-precio">' + c.sinPrecio + " producto(s) no tienen precio en el sistema: súmalos a mano.</p>";

    h += '<button type="button" class="verped" data-acc="verpedidos">' + (verPedidos ? "▼" : "▶") + " Pedidos de esta mesa (" + c.pedidos.length + ")</button>";
    if (verPedidos) {
      for (i = 0; i < c.pedidos.length; i++) {
        var p = c.pedidos[i];
        h += '<div class="ped"><b class="cif">#' + limpio(p.numero) + '</b>&nbsp;<span class="suave">' + hora(p.creado_en) + '</span><span class="chip est-' + limpio(p.estado) + '">' +
          limpio(TEXTO_ESTADO[p.estado] || p.estado) + '</span><span class="acc">';
        if (porAnular === p.id) {
          h += '<button type="button" class="no" data-acc="noanular">No</button><button type="button" class="si" data-acc="sianular" data-id="' + limpio(p.id) + '">Sí, anular</button>';
        } else {
          h += '<button type="button" data-acc="anular" data-id="' + limpio(p.id) + '">Anular</button>';
        }
        h += "</span></div>";
      }
    }
    h += '</div><div class="ppie"><p class="t">¿Cómo paga?</p><div class="metodos">';
    for (i = 0; i < PAGOS.length; i++) {
      h += '<button type="button" data-acc="metodo" data-valor="' + limpio(PAGOS[i]) + '"' + (metodo === PAGOS[i] ? ' class="elegido"' : "") + "><span>" + limpio(PAGOS[i]) + "</span></button>";
    }
    h += "</div>";
    if (enCocina) h += '<p class="aviso-cocina">Ojo: esta mesa todavía tiene pedidos en cocina.</p>';
    var texto = cobrando ? "Cobrando…" : (d && d.pago === "efectivo" && metodo === "Efectivo") ? "Recibí el efectivo" : metodo ? "Cobrar con " + limpio(metodo) : "Elige cómo paga";
    h += '<button type="button" id="cobrar" data-acc="cobrar"' + (!metodo || cobrando ? " disabled" : "") + "><span>" + texto + '</span><span class="cif">' + soles(c.total) + "</span></button></div></div>";
    return h;
  }

  function buscarCuenta(cuentas, mesa) {
    for (var i = 0; i < cuentas.length; i++) if (cuentas[i].mesa === mesa) return cuentas[i];
    return null;
  }

  function dibujarModal(cuentas) {
    var m = porId("modal");
    if (mesaAbierta === null) {
      m.style.display = "none";
      ultimoModal = "";
      return;
    }
    var c = buscarCuenta(cuentas, mesaAbierta);
    if (!c) {
      /* Otro aparato ya la cobró o la anuló. */
      mesaAbierta = null;
      m.style.display = "none";
      ultimoModal = "";
      aviso("Esa cuenta ya no está abierta.", true);
      return;
    }
    var h = htmlModal(c);
    m.style.display = "block";
    if (h !== ultimoModal) {
      var cuerpo = porId("pcuerpo");
      var pos = cuerpo ? cuerpo.scrollTop : 0;
      ultimoModal = h;
      m.innerHTML = h;
      cuerpo = porId("pcuerpo");
      if (cuerpo) cuerpo.scrollTop = pos;
    }
  }

  function dibujar() {
    var cuentas = armarCuentas();
    var porCobrar = 0;
    var i;
    for (i = 0; i < cuentas.length; i++) porCobrar += cuentas[i].total;
    porId("porcobrar").innerHTML = "Por cobrar: " + soles(porCobrar);
    porId("tab-cuentas").innerHTML = "Cuentas (" + cuentas.length + ")";
    var botones = ["cuentas", "delivery", "ventas"];
    for (i = 0; i < botones.length; i++) porId("tab-" + botones[i]).className = botones[i] === vista ? "activa" : "";
    var h;
    if (!cargado) h = '<p class="vacio">Cargando…</p>';
    else if (vista === "cuentas") h = htmlCuentas(cuentas);
    else if (vista === "delivery") h = htmlDelivery();
    else h = htmlVentas();
    if (h !== ultimaVista) {
      ultimaVista = h;
      porId("vista").innerHTML = h;
    }
    dibujarModal(cuentas);
  }

  function aviso(texto, error) {
    var a = porId("aviso");
    a.className = error ? "error" : "";
    a.innerHTML = limpio(texto);
    a.style.display = "block";
    if (tAviso) clearTimeout(tAviso);
    tAviso = setTimeout(function () { a.style.display = "none"; }, 3500);
  }

  function conexion(texto, clase) {
    porId("conexion").innerHTML = texto;
    porId("conexion").className = clase;
  }

  /* ---------- Conexión con Supabase ---------- */
  function pedir(metodoHttp, ruta, cuerpo, listo) {
    var x = new XMLHttpRequest();
    x.open(metodoHttp, URL_BASE + "/rest/v1/" + ruta);
    x.setRequestHeader("apikey", CLAVE);
    if (CLAVE.indexOf("eyJ") === 0) x.setRequestHeader("Authorization", "Bearer " + CLAVE);
    if (cuerpo) {
      x.setRequestHeader("Content-Type", "application/json");
      x.setRequestHeader("Prefer", "return=representation");
    }
    x.timeout = 10000;
    x.onreadystatechange = function () {
      if (x.readyState !== 4) return;
      var datos = null;
      if (x.status >= 200 && x.status < 300) {
        try { datos = JSON.parse(x.responseText); } catch (e) {}
      }
      listo(datos, x.status);
    };
    x.send(cuerpo ? JSON.stringify(cuerpo) : null);
  }

  function cargar() {
    if (cargando) return;
    cargando = true;
    var antes = cambios;
    var hoy = new Date(inicioHoyMs()).toISOString();
    var filtro = '(pagado.eq.false,creado_en.gte."' + hoy + '",pagado_en.gte."' + hoy + '")';
    var ruta = "pedidos?select=*&order=numero.asc&limit=1000&numero=gt.-" + Date.now() + "&or=" + encodeURIComponent(filtro);
    pedir("GET", ruta, null, function (datos, estado) {
      cargando = false;
      if (!datos) {
        conexion("Sin señal" + (estado ? " (" + estado + ")" : ""), "mal");
        return;
      }
      conexion("En vivo", "bien");
      /* Si se tocó algo mientras llegaba la respuesta, ya está vieja. */
      if (antes !== cambios) return;
      datos.sort(function (a, b) { return a.numero - b.numero; });
      pedidos = datos;
      cargado = true;
      dibujar();
    });
  }

  function cobrar() {
    if (!metodo || cobrando || mesaAbierta === null) return;
    var mesa = mesaAbierta;
    var forma = metodo;
    cobrando = true;
    cambios++;
    dibujar();
    pedir("PATCH", "pedidos?mesa=eq." + encodeURIComponent(mesa) + "&pagado=eq.false&estado=neq.anulado",
      { pagado: true, pagado_en: new Date().toISOString(), metodo_pago: forma }, function (datos) {
      cobrando = false;
      cambios++;
      if (!datos) {
        aviso("No se pudo cobrar. Revisa la conexión.", true);
        dibujar();
        return;
      }
      if (!datos.length) aviso("Esa cuenta ya estaba cobrada.", true);
      else aviso(mesa + " cobrada (" + forma + ")", false);
      mesaAbierta = null;
      dibujar();
      cargar();
    });
  }

  function anular(id) {
    cambios++;
    pedir("PATCH", "pedidos?id=eq." + encodeURIComponent(id), { estado: "anulado" }, function (datos) {
      cambios++;
      porAnular = null;
      if (!datos) aviso("No se pudo anular. Revisa la conexión.", true);
      else aviso("Pedido anulado", false);
      cargar();
      dibujar();
    });
  }

  function abrir(mesa) {
    mesaAbierta = mesa;
    porAnular = null;
    verPedidos = false;
    cobrando = false;
    ultimoModal = "";
    var cuenta = buscarCuenta(armarCuentas(), mesa);
    var d = cuenta ? deliveryDeCuenta(cuenta.pedidos) : null;
    /* En delivery ya se sabe cómo paga: se deja elegido. */
    metodo = d ? (d.pago === "efectivo" ? "Efectivo" : "Yape") : null;
    dibujar();
  }

  document.body.onclick = function (e) {
    var el = e.target || e.srcElement;
    if (el && el.id === "modal") {
      mesaAbierta = null;
      dibujar();
      return;
    }
    while (el && el !== document.body && !(el.getAttribute && el.getAttribute("data-acc"))) el = el.parentNode;
    if (!el || el === document.body || el.disabled) return;
    var acc = el.getAttribute("data-acc");
    if (acc === "vista") {
      vista = el.getAttribute("data-vista");
      dibujar();
    } else if (acc === "abrir") abrir(el.getAttribute("data-mesa"));
    else if (acc === "cerrar") {
      mesaAbierta = null;
      dibujar();
    } else if (acc === "metodo") {
      metodo = el.getAttribute("data-valor");
      dibujar();
    } else if (acc === "cobrar") cobrar();
    else if (acc === "verpedidos") {
      verPedidos = !verPedidos;
      dibujar();
    } else if (acc === "anular") {
      porAnular = el.getAttribute("data-id");
      dibujar();
    } else if (acc === "noanular") {
      porAnular = null;
      dibujar();
    } else if (acc === "sianular") anular(el.getAttribute("data-id"));
  };

  if (!HAY_DELIVERY) porId("tab-delivery").style.display = "none";
  if (!URL_BASE || !CLAVE) {
    conexion("Falta configurar Supabase", "mal");
    return;
  }
  dibujar();
  cargar();
  setInterval(cargar, 5000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) cargar();
  });
})();
</script>
<script>
/* Necesario para instalarla como app. */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
</script>
</body>
</html>`;

export function GET() {
  const valores: Record<string, string> = {
    __URL__: JSON.stringify((process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "")),
    __CLAVE__: JSON.stringify(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""),
    __PAGOS__: JSON.stringify(ajustes.pagos),
    __DELIVERY__: JSON.stringify(ajustes.delivery),
  };
  const html = PAGINA.replace(/__URL__|__CLAVE__|__PAGOS__|__DELIVERY__/g, (m) => valores[m]);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
