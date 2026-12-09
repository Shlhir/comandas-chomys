/**
 * COCINA PARA IPAD ANTIGUO (iOS 9) → https://comandas-chomys.vercel.app/ipad.html
 *
 * Safari 9 no puede con React ni con Tailwind 4, así que esta pantalla es una
 * página suelta en HTML + JavaScript antiguo (ES5). Lee y cambia la misma tabla
 * `pedidos` de Supabase, preguntando cada 4 segundos.
 *
 * Al editar el script de abajo: nada de const, let, =>, fetch ni comillas ` .
 */
import { ajustes } from "@/data/ajustes";

export const dynamic = "force-static";

const PAGINA = String.raw`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Cocina">
<meta name="robots" content="noindex">
<link rel="apple-touch-icon" href="/icono.png">
<title>Cocina Chomy's</title>
<style>
* { margin: 0; padding: 0; -webkit-box-sizing: border-box; box-sizing: border-box; }
body { background: #1f140a; color: #fff6dc; font-family: -apple-system, Helvetica, Arial, sans-serif; line-height: 1.3; }
header { padding: 10px 12px; background: #2d1e10; overflow: hidden; }
header h1 { float: left; font-size: 24px; color: #ffc52e; }
#conexion { float: right; font-size: 15px; font-weight: bold; padding: 5px 10px; border-radius: 14px; background: #6b5236; }
#conexion.bien { background: #2e7d32; }
#conexion.mal { background: #c13a1b; }
#abrir { float: right; width: auto; margin-right: 10px; background: #ffc52e; color: #3a2614; font-size: 17px; padding: 5px 16px; }
#panel { display: none; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(31,20,10,0.95); padding: 20px; z-index: 5; overflow: auto; }
#caja { background: #fffdf6; color: #3a2614; border-radius: 14px; padding: 16px; max-width: 560px; margin: 0 auto; }
#caja p { font-weight: bold; margin-bottom: 8px; }
#texto { width: 100%; height: 90px; font-family: inherit; font-size: 22px; padding: 10px; border: 2px solid #b89a78; border-radius: 10px; margin-bottom: 12px; -webkit-appearance: none; }
#para { overflow: hidden; margin-bottom: 6px; }
#para button { float: left; width: auto; font-size: 18px; padding: 10px 18px; margin: 0 8px 8px 0; background: #eadfce; color: #3a2614; }
#para button.elegida { background: #7a4a22; color: #fff6dc; }
#enviar { background: #2e7d32; color: #fff; font-size: 22px; padding: 14px; }
#cerrar { background: none; color: #6b5236; text-decoration: underline; font-size: 17px; padding: 14px 4px 2px; }
#columnas { display: -webkit-flex; display: flex; -webkit-align-items: flex-start; align-items: flex-start; padding: 6px; }
.columna { -webkit-flex: 1; flex: 1; min-width: 0; padding: 0 4px; }
.columna.ancha { -webkit-flex: 2; flex: 2; }
.ancha .lista { display: -webkit-flex; display: flex; -webkit-flex-wrap: wrap; flex-wrap: wrap; -webkit-align-items: flex-start; align-items: flex-start; margin: 0 -4px; }
.ancha .tarjeta { width: -webkit-calc(50% - 8px); width: calc(50% - 8px); margin: 0 4px 10px; }
.ancha .vacio { width: 100%; margin: 0 4px; }
h2 { font-size: 18px; padding: 6px 10px; border-radius: 10px; margin-bottom: 8px; }
.vacio { text-align: center; padding: 24px 6px; color: #a89878; border: 2px dashed #4a3a28; border-radius: 12px; }
.tarjeta { background: #fffdf6; color: #3a2614; border-radius: 14px; margin-bottom: 10px; overflow: hidden; border: 4px solid #fffdf6; }
.tarjeta.nueva { border-color: #ffc52e; }
.tarjeta.tarde { border-color: #c13a1b; }
.titulo { background: #ffe08a; padding: 8px 10px; }
.tarde .titulo { background: #c13a1b; color: #fff; }
.titulo b { display: block; font-size: 22px; word-wrap: break-word; }
.titulo span { font-size: 14px; font-weight: bold; }
.cuerpo { padding: 8px 10px; word-wrap: break-word; }
.linea { font-size: 29px; line-height: 1.2; font-weight: bold; margin-bottom: 7px; }
.linea i { font-style: normal; color: #7a4a22; font-size: 33px; margin-right: 5px; }
.linea em { display: block; font-style: normal; font-size: 16px; background: #ffc52e; padding: 2px 7px; border-radius: 6px; margin-top: 2px; }
.empacar { border: 2px dashed #b89a78; background: #fff6dc; border-radius: 10px; padding: 7px; }
.empacar p { font-size: 13px; font-weight: bold; color: #7a4a22; margin-bottom: 5px; }
.nota { background: #fde0d6; color: #c13a1b; font-weight: bold; padding: 7px; border-radius: 8px; margin-top: 4px; }
.pie { font-size: 14px; color: #6b5236; margin-top: 6px; }
button { display: block; width: 100%; border: 0; border-radius: 10px; font-family: inherit; font-weight: bold; -webkit-appearance: none; }
.accion { font-size: 22px; padding: 16px 4px; }
.preparando .accion, h2.listo { background: #2e7d32; color: #fff; }
h2.preparando { background: #7a4a22; color: #fff6dc; }
.listo .accion { background: #eadfce; color: #3a2614; font-size: 17px; padding: 12px 4px; }
.deshacer { background: none; color: #6b5236; text-decoration: underline; font-size: 15px; padding: 11px 4px 3px; font-weight: normal; }
#inicio { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(31,20,10,0.95); padding: 30% 40px 0; z-index: 10; }
#inicio button { background: #ffc52e; color: #3a2614; font-size: 32px; padding: 40px 10px; }
#inicio small { display: block; font-size: 16px; font-weight: normal; margin-top: 10px; }
</style>
</head>
<body>
<header><h1>Cocina</h1><div id="conexion">Conectando</div><button type="button" id="abrir">Mensaje</button></header>
<div id="panel"><div id="caja">
<p>Mensaje para la mesera</p>
<textarea id="texto" maxlength="200" placeholder="Escribe aquí..."></textarea>
<p>¿Para quién?</p>
<div id="para"></div>
<button type="button" id="enviar">Enviar</button>
<button type="button" id="cerrar">Cancelar</button>
</div></div>
<div id="columnas"></div>
<div id="inicio"><button type="button" id="empezar">Empezar turno<small>Toca para activar el timbre</small></button></div>
<script>
(function () {
  var URL_BASE = __URL__;
  var CLAVE = __CLAVE__;
  var MINUTOS_ALERTA = __ALERTA__;
  var COLUMNAS = [
    ["preparando", "Preparando", "Nada en preparación"],
    ["listo", "Listos", "Nada esperando"]
  ];
  var pedidos = [];
  var vistos = null;
  var cambios = 0;
  var cargando = false;
  var dibujado = "";
  var audio = null;

  function porId(id) { return document.getElementById(id); }

  function limpio(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function conexion(texto, clase) {
    porId("conexion").innerHTML = texto;
    porId("conexion").className = clase;
  }

  function pedir(metodo, ruta, cuerpo, listo, preferir) {
    var x = new XMLHttpRequest();
    x.open(metodo, URL_BASE + "/rest/v1/" + ruta);
    x.setRequestHeader("apikey", CLAVE);
    if (CLAVE.indexOf("eyJ") === 0) x.setRequestHeader("Authorization", "Bearer " + CLAVE);
    if (cuerpo) {
      x.setRequestHeader("Content-Type", "application/json");
      x.setRequestHeader("Prefer", preferir || "return=representation");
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

  /* Medianoche de hoy en Lima (UTC-5). */
  function inicioDeHoy() {
    var d = new Date(Date.now() - 18000000);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + 18000000).toISOString();
  }

  function cargar() {
    if (cargando) return;
    cargando = true;
    var antes = cambios;
    var hoy = inicioDeHoy();
    var filtro = '(pagado.eq.false,creado_en.gte."' + hoy + '",pagado_en.gte."' + hoy + '")';
    /* "numero mayor que -hora" no filtra nada: evita que Safari repita una respuesta guardada. */
    var ruta = "pedidos?select=*&estado=in.(pendiente,preparando,listo)&order=numero.asc&limit=200" +
      "&numero=gt.-" + Date.now() + "&or=" + encodeURIComponent(filtro);
    pedir("GET", ruta, null, function (datos, estado) {
      cargando = false;
      if (!datos) {
        conexion("Sin señal" + (estado ? " (" + estado + ")" : ""), "mal");
        return;
      }
      conexion("En vivo", "bien");
      /* Si se tocó un botón mientras llegaba la respuesta, ya está vieja. */
      if (antes !== cambios) return;
      var ahora = {};
      var hayNuevo = false;
      for (var i = 0; i < datos.length; i++) {
        ahora[datos[i].id] = true;
        if (vistos && !vistos[datos[i].id] && datos[i].estado === "pendiente") hayNuevo = true;
      }
      /* Se recuerdan todos los ya vistos para no repetir el timbre al deshacer. */
      if (!vistos) vistos = ahora;
      else for (var id in ahora) vistos[id] = true;
      pedidos = datos;
      dibujar();
      if (hayNuevo) timbre();
    });
  }

  function mover(id, estado) {
    cambios++;
    conexion("Guardando", "");
    pedir("PATCH", "pedidos?estado=neq.anulado&id=eq." + encodeURIComponent(id), { estado: estado }, function (datos) {
      cambios++;
      if (!datos || !datos.length) {
        alert("No se pudo guardar. Revisa la conexión.");
      } else {
        for (var i = 0; i < pedidos.length; i++) {
          if (pedidos[i].id === id) pedidos[i] = datos[0];
        }
        dibujar();
      }
      cargar();
    });
  }

  /* Safari 9 no siempre entiende la fecha con microsegundos. */
  function fecha(texto) {
    return new Date(String(texto).replace(/(\.\d{3})\d+/, "$1")).getTime();
  }

  /* Suma las porciones de pollo: 3 de "1/4 de pollo" se lee "3/4 de pollo".
     Los demás productos devuelven "" y se muestran con su cantidad. */
  function porcion(nombre, cantidad) {
    /* Mostros: solo se suman las porciones, sin simplificar ("2/4 mostro"). */
    var mostro = /^\s*1\/(\d+)\s+(mostr(o|ito))\s*$/i.exec(nombre);
    if (mostro) return cantidad + "/" + mostro[1] + " " + mostro[2];
    var m = /^\s*1\/(2|4|8)\s+(de\s+)?pollo\s*$/i.exec(nombre);
    if (!m) return "";
    var octavos = cantidad * (8 / Number(m[1]));
    var enteros = Math.floor(octavos / 8);
    var arriba = octavos % 8;
    var abajo = 8;
    while (arriba && arriba % 2 === 0) { arriba /= 2; abajo /= 2; }
    var fraccion = arriba ? arriba + "/" + abajo : "";
    if (!enteros) return fraccion + (abajo === 2 ? " pollo" : " de pollo");
    return enteros + (enteros === 1 ? " pollo" : " pollos") + (fraccion ? " y " + fraccion : "");
  }

  function lineaHtml(l) {
    var junto = porcion(l.nombre, l.cantidad);
    return '<div class="linea">' + (junto ? limpio(junto) : "<i>" + limpio(l.cantidad) + "×</i>" + limpio(l.nombre)) +
      (l.nota ? "<em>" + limpio(l.nota) + "</em>" : "") + "</div>";
  }

  /* Los pedidos nuevos se muestran directo en "Preparando". En la base siguen
     como "pendiente" para que la mesera todavía pueda anularlos. */
  function columnaDe(p) {
    return p.estado === "pendiente" ? "preparando" : p.estado;
  }

  function tarjeta(p) {
    var ms = Date.now() - fecha(p.creado_en);
    var minutos = Math.max(0, Math.floor(ms / 60000));
    var clase = "tarjeta " + columnaDe(p);
    if (p.estado !== "listo" && minutos >= MINUTOS_ALERTA) clase += " tarde";
    else if (p.estado === "pendiente" && ms < 30000) clase += " nueva";

    var preparar = "";
    var empacar = "";
    for (var i = 0; i < p.lineas.length; i++) {
      var l = p.lineas[i];
      if (l.clave === "envio") continue;
      if (l.cocina === false) empacar += lineaHtml(l);
      else preparar += lineaHtml(l);
    }

    var h = '<div class="' + clase + '"><div class="titulo"><b>' + limpio(p.mesa) + "</b><span>" +
      (p.delivery ? "DELIVERY · " : "") + "#" + limpio(p.numero) + " · " + minutos + ' min</span></div><div class="cuerpo">';
    h += preparar;
    if (empacar) h += '<div class="empacar"><p>BEBIDAS PARA EMPACAR</p>' + empacar + "</div>";
    if (p.nota) h += '<div class="nota">' + limpio(p.nota) + "</div>";
    if (p.mesera) h += '<div class="pie">' + limpio(p.mesera) + "</div>";

    var boton = "";
    var volver = "";
    if (columnaDe(p) === "preparando") boton = ["listo", "¡Listo!"];
    if (p.estado === "listo") {
      volver = "preparando";
      if (p.delivery) h += '<div class="pie"><b>Esperando al repartidor</b></div>';
      else boton = ["entregado", "Ya lo recogieron"];
    }
    h += "</div>";
    var quien = ' data-id="' + limpio(p.id) + '"';
    if (boton) h += '<div class="cuerpo"><button type="button" class="accion"' + quien + ' data-estado="' + boton[0] + '">' + boton[1] + "</button></div>";
    if (volver) h += '<button type="button" class="deshacer"' + quien + ' data-estado="' + volver + '">Deshacer</button>';
    return h + "</div>";
  }

  function dibujar() {
    var h = "";
    for (var c = 0; c < COLUMNAS.length; c++) {
      var estado = COLUMNAS[c][0];
      var cuantos = 0;
      var lista = "";
      for (var i = 0; i < pedidos.length; i++) {
        if (columnaDe(pedidos[i]) === estado) { cuantos++; lista += tarjeta(pedidos[i]); }
      }
      h += '<div class="columna' + (estado === "preparando" ? " ancha" : "") + '"><h2 class="' + estado + '">' +
        COLUMNAS[c][1] + " " + cuantos + '</h2><div class="lista">' +
        (lista || '<div class="vacio">' + COLUMNAS[c][2] + "</div>") + "</div></div>";
    }
    /* Solo se redibuja si algo cambió, para no "comerse" los toques. */
    if (h !== dibujado) {
      dibujado = h;
      porId("columnas").innerHTML = h;
    }
  }

  function nota(frecuencia, cuando, dura, volumen) {
    var o = audio.createOscillator();
    var g = audio.createGain();
    var t = audio.currentTime + 0.02 + cuando;
    o.type = "square";
    o.frequency.value = frecuencia;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volumen, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    o.connect(g);
    g.connect(audio.destination);
    o.start(t);
    o.stop(t + dura + 0.05);
  }

  function timbre() {
    if (!audio) return;
    for (var r = 0; r < 2; r++) {
      nota(784, r * 0.8, 0.18, 0.6);
      nota(988, r * 0.8 + 0.16, 0.18, 0.6);
      nota(1319, r * 0.8 + 0.32, 0.35, 0.6);
    }
  }

  var destino = "";
  var meseras = {};

  /* "" = todas. Los nombres salen de los pedidos que llegaron hoy. */
  function dibujarPara() {
    var nombres = [""].concat(Object.keys(meseras).sort());
    var h = "";
    for (var i = 0; i < nombres.length; i++) {
      h += '<button type="button" data-para="' + limpio(nombres[i]) + '"' +
        (nombres[i] === destino ? ' class="elegida"' : "") + ">" + (limpio(nombres[i]) || "Todas") + "</button>";
    }
    porId("para").innerHTML = h;
  }

  function cerrarPanel() {
    porId("texto").blur();
    porId("panel").style.display = "none";
  }

  porId("abrir").onclick = function () {
    destino = "";
    dibujarPara();
    porId("panel").style.display = "block";
    /* Los pedidos ya entregados también dicen quién está atendiendo hoy. */
    pedir("GET", "pedidos?select=mesera&limit=200&order=numero.desc&creado_en=gte." +
      encodeURIComponent(inicioDeHoy()) + "&numero=gt.-" + Date.now(), null, function (datos) {
      if (!datos) return;
      for (var i = 0; i < datos.length; i++) {
        if (datos[i].mesera) meseras[datos[i].mesera] = true;
      }
      dibujarPara();
    });
  };

  porId("cerrar").onclick = cerrarPanel;

  porId("para").onclick = function (e) {
    if (e.target.tagName !== "BUTTON") return;
    destino = e.target.getAttribute("data-para");
    dibujarPara();
  };

  porId("enviar").onclick = function () {
    var boton = this;
    var texto = porId("texto").value.trim();
    if (!texto || boton.disabled) return;
    boton.disabled = true;
    pedir("POST", "mensajes", { texto: texto, para: destino }, function (datos, estado) {
      boton.disabled = false;
      if (estado !== 201) {
        alert("No se pudo enviar (" + estado + ").");
        return;
      }
      porId("texto").value = "";
      cerrarPanel();
      alert("Mensaje enviado");
    }, "return=minimal");
  };

  porId("empezar").onclick = function () {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audio = new Ctx();
      if (audio.resume) audio.resume();
      timbre();
    }
    porId("inicio").style.display = "none";
  };

  porId("columnas").onclick = function (e) {
    var b = e.target;
    if (b.tagName !== "BUTTON" || b.disabled) return;
    b.disabled = true;
    dibujado = "";
    mover(b.getAttribute("data-id"), b.getAttribute("data-estado"));
  };

  if (!URL_BASE || !CLAVE) {
    conexion("Falta configurar Supabase", "mal");
    return;
  }
  dibujar();
  cargar();
  setInterval(cargar, 4000);
})();
</script>
</body>
</html>`;

export function GET() {
  const valores: Record<string, string> = {
    __URL__: JSON.stringify((process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "")),
    __CLAVE__: JSON.stringify(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""),
    __ALERTA__: String(ajustes.minutosAlerta),
  };
  const html = PAGINA.replace(/__URL__|__CLAVE__|__ALERTA__/g, (m) => valores[m]);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
