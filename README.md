# Comandas de Pollería Chomy's

App interna para que las meseras anoten los pedidos desde el celular y la cocina los reciba al instante.

**Publicada en:** https://comandas-chomys.vercel.app (Vercel, conectada al repositorio privado `Shlhir/comandas-chomys`: cada cambio que se sube a GitHub se publica solo).

| Pantalla  | Dirección  | Quién la usa   | Qué hace                                                                     |
| --------- | ---------- | -------------- | ---------------------------------------------------------------------------- |
| Inicio    | `/`        | Todos          | Elegir la pantalla                                                           |
| Mesera    | `/mesera`  | Meseras        | Elegir mesa → tocar productos → notas → **Enviar a cocina**. Le suena cuando su pedido está listo |
| Cocina    | `/cocina`  | Cocinero       | Ve los pedidos nuevos con timbre, los pasa a **Preparando** y **¡Listo!**    |
| Caja      | `/caja`    | Caja / dueños  | Cuentas abiertas por mesa, cobro (Efectivo, Yape, etc.) y **ventas del día** |
| Delivery  | `/delivery`| Repartidores   | Aviso cuando un delivery está listo, **Lo llevo yo**, mapa, llamar/WhatsApp, cobro con vuelto y **foto del Yape** |
| Carta     | `/carta`   | Dueños (con PIN) | Cambiar precios, marcar agotados, agregar o quitar productos. Llega al instante a las meseras |

---

## 1. Probarla en tu computadora (modo demo)

Abre una terminal dentro de esta carpeta y escribe:

```bash
npm install     # solo la primera vez
npm run dev
```

Abre http://localhost:3000. Para simular el local, abre **tres pestañas**: `/mesera`, `/cocina` y `/caja`. Lo que envíes desde Mesera aparece en Cocina al instante.

> En **modo demo** los pedidos se guardan en el navegador y solo se comparten entre pestañas del mismo dispositivo. Para usarla entre celulares, sigue el paso 3.

## 1b. Abrirla en tu celular (misma red WiFi)

1. Conecta la laptop y el celular **al mismo WiFi**.
2. En la terminal, dentro de esta carpeta, escribe:
   ```bash
   npm run celular
   ```
3. Espera a que aparezca `Network: http://192.168.X.X:3000`. Esa es la dirección para el celular. Si no aparece, escribe `ipconfig` en otra terminal y busca **Dirección IPv4**.
4. Si Windows pregunta si Node.js puede usar la red, marca **Redes privadas** y pulsa **Permitir**.
5. En el celular, abre Chrome y escribe esa dirección, por ejemplo `http://192.168.1.35:3000`.

> En **modo demo** el celular y la laptop **no comparten pedidos**: cada dispositivo guarda los suyos. Sirve para ver cómo se ve y se usa en el celular. Para que un pedido enviado desde un celular llegue a otro, conecta Supabase (paso 3).
>
> Si la laptop se apaga o cierras la terminal, el celular deja de abrir la app. Para tenerla siempre disponible, publícala (paso 4).

## 2. Cambiar precios y productos (pantalla Carta)

1. Abre **`/carta`** (o toca «Administrar carta y precios» en el inicio).
2. **La primera vez** te pide **crear un PIN** de 4 a 6 números. Solo deben saberlo los dueños.
3. Cambia lo que necesites:
   - **Precio:** escribe el número (acepta `3.50` o `3,50`). Vacío = «precio por confirmar».
   - **Agotado:** el producto se ve tachado y la mesera no puede elegirlo.
   - **Oculto:** desaparece de la pantalla de la mesera (por ejemplo, un plato de temporada).
   - **Tamaños:** «Tiene varios tamaños» para productos como el pollo (1/8, 1/4…).
   - **Agregar producto / categoría**, o borrarlos con el tachito.
   - **Se prepara en cocina** (en cada categoría): si está apagado, como en **Bebidas**, esos productos **no llegan a cocina** cuando son de una mesa: solo se suman a la cuenta en Caja. En pedidos **para llevar** sí llegan a cocina, en un bloque «Bebidas para empacar».
4. Toca **Guardar**. Las meseras ven el cambio al instante, sin recargar.

Nada se guarda hasta tocar **Guardar**; **Descartar** deshace todo lo que no guardaste.

**Seguridad:** el PIN se revisa en el servidor (Supabase), no en el celular, y se guarda cifrado. Después de 5 intentos fallidos se bloquea 10 minutos. El candado 🔒 de arriba permite **cambiar el PIN**.

**¿Olvidaste el PIN?** Entra a Supabase → *SQL Editor* → *New query*, pega esta línea y pulsa *Run*. Luego abre `/carta` y crea uno nuevo:

```sql
update privado.seguridad set pin_hash = null, intentos_fallidos = 0, bloqueado_hasta = null where id = 1;
```

> El archivo `src/data/menu.ts` ahora es solo la carta **inicial**: se usa en modo demo y como respaldo si un celular nunca pudo descargar la carta. Los cambios del día a día se hacen en `/carta`.

## 2a. Para llevar

Toca **Nuevo para llevar** y anota el pedido: recibe un número del día (**#1, #2…**). El nombre del cliente es opcional: se escribe al enviar o después con **Poner nombre**. Si no lo dan, cocina y caja lo ven como «Llevar · #7».

## 2b. Delivery

1. **Anotar:** en `/mesera` toca **Nuevo delivery** y elige los productos. Los datos del cliente (nombre, teléfono, dirección, zona y cómo paga) se llenan tocando la franja **Datos del cliente**, antes o después, incluso cuando ya se envió a cocina. Mientras falten, el delivery dice **Sin datos** y el repartidor no puede llevarlo. El costo de envío se suma solo al elegir la zona.
2. **Cocina** lo ve con la etiqueta **DELIVERY** y las bebidas en «para empacar». Cuando lo marca **¡Listo!**, suena en `/delivery`.
3. **Repartidor:** abre `/delivery` en su celular, escribe su nombre una vez y toca **Empezar turno**. Toca **Lo llevo yo**, usa **Mapa / Llamar / WhatsApp**, cobra (ve el vuelto si es efectivo), toma la **foto del Yape** si corresponde y toca **Entregado**.
4. **Caja → Delivery:** cuadre por repartidor (efectivo por entregar, Yape, envíos). **Recibir efectivo** o **Cobrar** cierra la cuenta.
5. **Zonas y precios de envío:** `/carta` → **Zonas de delivery** (con el PIN).

**Privacidad:** teléfono, dirección y foto del Yape se borran solos a los 30 días (lo hace la caja al abrirse; cambia `diasDatosDelivery` en `src/data/ajustes.ts`). La foto es un registro: confirma en el Yape del local que el pago llegó.

## 2c. Avisos con la app cerrada (notificaciones)

Cada celular toca una vez **Activar avisos** (arriba, en Cocina, Mesera o Delivery) y acepta el permiso. Desde ahí le llega una notificación aunque la app esté cerrada o el celular bloqueado:

| Pasa esto | Le llega a |
| --- | --- |
| Entra un pedido nuevo | Cocina |
| Un pedido de mesa está **¡Listo!** | La mesera que lo anotó (si no puso nombre, a todas) |
| Un delivery está **¡Listo!** | Los repartidores |

- **Android:** funciona en Chrome, instalada o no (mejor instalada).
- **iPhone:** solo funciona si la app está **instalada en la pantalla de inicio** (Safari → Compartir → *Agregar a inicio*) y el iPhone tiene iOS 16.4 o más. El botón lo explica.
- Si alguien tocó «Bloquear» por error, hay que permitir las notificaciones desde los ajustes del navegador (el botón dice cómo).
- Con la app abierta en esa pantalla no llega notificación (ya suena el timbre normal).
- **¿Vas a hacer pruebas?** En `/carta` (con el PIN) toca **Pausar 3 horas**: ningún celular recibe notificaciones y arriba aparece «Avisos en pausa». Se activan solos al terminar las 3 horas, o antes con **Activar ahora**. Ojo: quien tenga la app *abierta* en Cocina igual verá y oirá los pedidos de prueba.

**Cómo está armado (para otro cliente):** ejecuta `supabase/notificaciones.sql` y luego `supabase/pausar-avisos.sql` en el SQL Editor y publica la función `supabase/functions/avisar` (Edge Functions → *Deploy a new function* → *Via editor*, nombre `avisar`, pega `index.ts`, y en *Settings* apaga **Verify JWT**). Las claves se crean solas; no hay que copiar ninguna. En el SQL cambia la dirección `https://<tu-proyecto>.supabase.co/functions/v1/avisar` por la del proyecto nuevo.

## 3. Otros ajustes (mesas, notas rápidas, pagos)

| Quiero…                                          | Archivo               | Qué hago                                          |
| ------------------------------------------------ | --------------------- | ------------------------------------------------- |
| Cambiar el número de mesas                       | `src/data/ajustes.ts` | Cambio `numeroMesas: 22`                           |
| Cambiar las notas rápidas ("Pecho", "Helada"…)   | `src/data/ajustes.ts` | Edito la lista `notasRapidas` de cada categoría   |
| Cambiar cuándo un pedido se pinta de rojo        | `src/data/ajustes.ts` | Cambio `minutosAlerta: 15`                         |
| Cambiar las formas de pago                       | `src/data/ajustes.ts` | Edito la lista `pagos`                             |

⚠️ **Bebidas y extras todavía no tienen precio.** Pónselos desde `/carta` antes de usar la app en el local.

## 4. Conectar Supabase (para que funcione entre celulares)

✅ **Ya está hecho** para Chomy's: proyecto `comandas-chomys` en la organización *Leandro Web* (plan gratis), con la tabla creada y las claves en `.env.local`. Estos pasos quedan como guía para repetirlo con otro cliente.

Supabase es la base de datos en la nube que avisa a todos los celulares cuando llega o cambia un pedido. Su plan gratuito alcanza de sobra para un local.

1. Entra a https://supabase.com, crea una cuenta y pulsa **New project**. Nombre: `comandas-chomys`. Región: la más cercana (por ejemplo, *South America (São Paulo)*). Guarda la contraseña que te pide.
2. Cuando el proyecto esté listo, ve a **SQL Editor → New query**, pega **todo** el archivo `supabase/esquema.sql` y pulsa **Run**. Debe decir *Success*. Repite con `supabase/carta.sql` (carta editable y PIN). Si la base de datos se creó antes de diciembre de 2026, ejecuta también `supabase/bebidas.sql` (permite guardar bebidas sin pasar por cocina) y `supabase/delivery.sql` (área de delivery).
3. Ve a **Project Settings → API Keys** y copia:
   - la **Project URL** (está en la página principal del proyecto)
   - la **Publishable key** (empieza con `sb_publishable_`)
4. En esta carpeta, copia el archivo `.env.example` y renómbralo como **`.env.local`**. Pega ahí las dos claves:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```
5. Detén `npm run dev` (Ctrl + C) y vuelve a ejecutarlo. El aviso "Modo demo" desaparece y arriba a la derecha verás **En vivo** 🟢.

> La clave *publishable* está hecha para ir en páginas web; nunca pegues aquí una clave *secret* (`sb_secret_...`).

## 5. Publicarla en internet (Vercel, gratis)

✅ **Ya está publicada** en https://comandas-chomys.vercel.app. Estos pasos quedan como guía para otros clientes.

1. Sube esta carpeta a un repositorio en tu GitHub (por ejemplo `comandas-chomys`). El archivo `.env.local` **no** se sube (está en `.gitignore`), y así debe ser.
2. En https://vercel.com → **Add New → Project** → elige el repositorio.
3. En **Environment Variables**, agrega las mismas dos variables del paso 3 (`NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
4. Pulsa **Deploy**. Te dará un enlace como `https://comandas-chomys.vercel.app`.

## 6. Instalarla en los celulares del local

1. En cada celular, abre el enlace en **Chrome**.
2. Menú ⋮ → **Agregar a pantalla de inicio** (o **Instalar app**).
3. Cada mesera entra a **Mesera** y escribe su nombre (se pide una sola vez por celular).
4. En la tablet o celular de cocina, entra a **Cocina** y toca **Empezar turno**: activa el timbre y evita que la pantalla se apague. Déjala enchufada.

## Limitaciones de esta versión (para que las conozcas)

- **Avisos con la app cerrada:** solo en los celulares que tocaron «Activar avisos». En iPhone exige instalar la app en inicio. Los ahorradores de batería agresivos de algunos Android pueden retrasarlos.
- **Sin contraseña**, como elegimos: cualquiera que tenga el enlace puede abrir las pantallas. No compartas el enlace fuera del equipo. La base de datos **no permite borrar** pedidos, solo anularlos, así que siempre queda el historial.
- **Si se va el internet**, aparece "Sin señal" en rojo. Al volver la conexión, la app se pone al día sola. Mientras tanto, los pedidos nuevos no se pueden enviar: la mesera ve un aviso de error y no pierde lo que había anotado.

## Mejoras posibles

- PIN también para caja y cocina.
- Ordenar productos arrastrándolos en la pantalla Carta.
- Impresora térmica en cocina (que cada pedido también salga impreso).
- Imprimir la precuenta desde caja.
- Reporte semanal o mensual de ventas.

## Comandos

```bash
npm run dev     # ver en tu computadora
npm run celular # abrirla desde el celular (misma WiFi)
npm run build   # generar la versión final (carpeta out)
npm run lint    # revisar el código
```

## Archivos principales

```
src/app/carta/page.tsx      ← pantalla Carta (precios, con PIN)
src/data/menu.ts            ← carta inicial (demo y respaldo)
src/data/ajustes.ts         ← mesas, notas rápidas, pagos
src/app/mesera/page.tsx     ← pantalla de la mesera
src/app/cocina/page.tsx     ← pantalla de cocina
src/app/caja/page.tsx       ← pantalla de caja
src/lib/almacen/            ← dónde se guardan los pedidos (demo o Supabase)
supabase/esquema.sql        ← tabla de pedidos para Supabase
supabase/carta.sql          ← carta editable y PIN (seguridad en el servidor)
supabase/bebidas.sql        ← actualización: bebidas de mesa que no pasan por cocina
supabase/delivery.sql       ← actualización: delivery, zonas y fotos del Yape
```
