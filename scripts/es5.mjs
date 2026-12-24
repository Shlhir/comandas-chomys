// El iPad con iOS 9 no entiende JavaScript moderno: tras compilar, se traduce
// a ES5 el código de la mesera antigua para que el iPad lo reciba listo.
import { readFileSync, writeFileSync } from "node:fs";
import babel from "@babel/standalone";

const archivo = "out/mesera-antigua.html";
let html = readFileSync(archivo, "utf8");

function cambiar(patron, nuevo) {
  if (!patron.test(html)) throw new Error("es5.mjs: no se encontró " + patron);
  html = html.replace(patron, nuevo);
}

cambiar(/<script src="[^"]*babel[^"]*"><\/script>\n/, "");
// iOS 9 no tiene zonas horarias: Lima es UTC-5.
cambiar(/function hora\(iso\) \{.*\}/, () => 'function hora(iso) { const d = new Date(new Date(iso).getTime() - 18000000); const m = d.getUTCMinutes(); return d.getUTCHours() + ":" + (m < 10 ? "0" : "") + m; }');
cambiar(/#arriba \{ position: sticky;/, "#arriba { position: -webkit-sticky; position: sticky;");
cambiar(/\.mesa \{ aspect-ratio: 1;/, ".mesa { min-height: 96px; aspect-ratio: 1;");
cambiar(/<script type="text\/babel"[^>]*>([\s\S]*?)<\/script>/, (_, codigo) =>
  "<script>" + babel.transform(codigo, { presets: ["env"], sourceType: "script", comments: false }).code + "</script>");

writeFileSync(archivo, html);
