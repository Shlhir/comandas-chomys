# Comandas de Pollería Chomy's

App interna para que las meseras anoten los pedidos desde el celular y la cocina los reciba al instante.

**Publicada en:** https://comandas-chomys.vercel.app (Vercel, conectada al repositorio privado `Shlhir/comandas-chomys`: cada cambio que se sube a GitHub se publica solo).

| Pantalla  | Dirección  | Quién la usa   | Qué hace                                                                     |
| --------- | ---------- | -------------- | ---------------------------------------------------------------------------- |
| Inicio    | `/`        | Todos          | Elegir la pantalla                                                           |
| Mesera    | `/mesera`  | Meseras        | Elegir mesa → tocar productos → notas → **Enviar a cocina**. Le suena cuando su pedido está listo |
| Cocina    | `/cocina`  | Cocinero       | Ve los pedidos nuevos con timbre, los pasa a **Preparando** y **¡Listo!**    |
| Caja      | `/caja`    | Caja / dueños  | Cuentas abiertas por mesa, cobro (Efectivo, Yape, etc.) y **ventas del día** |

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

## 2. Cambiar productos, precios y ajustes

| Quiero…                                          | Archivo               | Qué hago                                          |
| ------------------------------------------------ | --------------------- | ------------------------------------------------- |
| Cambiar un precio                                | `src/data/menu.ts`    | Cambio el número de `precio: 17` (sin "S/")        |
| Poner el precio de una bebida o extra            | `src/data/menu.ts`    | Cambio `precio: null` por el número               |
| Marcar algo como agotado                         | `src/data/menu.ts`    | Le agrego `disponible: false,`                     |
| Cambiar el número de mesas                       | `src/data/ajustes.ts` | Cambio `numeroMesas: 10`                           |
| Cambiar las notas rápidas ("Pecho", "Helada"…)   | `src/data/ajustes.ts` | Edito la lista `notasRapidas` de cada categoría   |
| Cambiar cuándo un pedido se pinta de rojo        | `src/data/ajustes.ts` | Cambio `minutosAlerta: 15`                         |
| Cambiar las formas de pago                       | `src/data/ajustes.ts` | Edito la lista `pagos`                             |

⚠️ **Bebidas y extras todavía no tienen precio** (están en `null`, igual que en la carta). Se pueden anotar y enviar a cocina, pero la caja avisa que debe cobrarlos a mano. Ponles precio antes de usar la app en el local.

## 3. Conectar Supabase (para que funcione entre celulares)

✅ **Ya está hecho** para Chomy's: proyecto `comandas-chomys` en la organización *Leandro Web* (plan gratis), con la tabla creada y las claves en `.env.local`. Estos pasos quedan como guía para repetirlo con otro cliente.

Supabase es la base de datos en la nube que avisa a todos los celulares cuando llega o cambia un pedido. Su plan gratuito alcanza de sobra para un local.

1. Entra a https://supabase.com, crea una cuenta y pulsa **New project**. Nombre: `comandas-chomys`. Región: la más cercana (por ejemplo, *South America (São Paulo)*). Guarda la contraseña que te pide.
2. Cuando el proyecto esté listo, ve a **SQL Editor → New query**, pega **todo** el archivo `supabase/esquema.sql` y pulsa **Run**. Debe decir *Success*.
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

## 4. Publicarla en internet (Vercel, gratis)

✅ **Ya está publicada** en https://comandas-chomys.vercel.app. Estos pasos quedan como guía para otros clientes.

1. Sube esta carpeta a un repositorio en tu GitHub (por ejemplo `comandas-chomys`). El archivo `.env.local` **no** se sube (está en `.gitignore`), y así debe ser.
2. En https://vercel.com → **Add New → Project** → elige el repositorio.
3. En **Environment Variables**, agrega las mismas dos variables del paso 3 (`NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
4. Pulsa **Deploy**. Te dará un enlace como `https://comandas-chomys.vercel.app`.

## 5. Instalarla en los celulares del local

1. En cada celular, abre el enlace en **Chrome**.
2. Menú ⋮ → **Agregar a pantalla de inicio** (o **Instalar app**).
3. Cada mesera entra a **Mesera** y escribe su nombre (se pide una sola vez por celular).
4. En la tablet o celular de cocina, entra a **Cocina** y toca **Empezar turno**: activa el timbre y evita que la pantalla se apague. Déjala enchufada.

## Limitaciones de esta versión (para que las conozcas)

- **El aviso de "listo" suena solo si la app está abierta** en el celular de la mesera. Si el celular está bloqueado o la app cerrada, no suena. Para eso harían falta notificaciones push, que pueden ser la siguiente mejora.
- **Sin contraseña**, como elegimos: cualquiera que tenga el enlace puede abrir las pantallas. No compartas el enlace fuera del equipo. La base de datos **no permite borrar** pedidos, solo anularlos, así que siempre queda el historial.
- **Si se va el internet**, aparece "Sin señal" en rojo. Al volver la conexión, la app se pone al día sola. Mientras tanto, los pedidos nuevos no se pueden enviar: la mesera ve un aviso de error y no pierde lo que había anotado.

## Mejoras posibles

- PIN de 4 dígitos para caja y cocina.
- Impresora térmica en cocina (que cada pedido también salga impreso).
- Notificaciones push para las meseras.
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
src/data/menu.ts            ← productos y precios
src/data/ajustes.ts         ← mesas, notas rápidas, pagos
src/app/mesera/page.tsx     ← pantalla de la mesera
src/app/cocina/page.tsx     ← pantalla de cocina
src/app/caja/page.tsx       ← pantalla de caja
src/lib/almacen/            ← dónde se guardan los pedidos (demo o Supabase)
supabase/esquema.sql        ← tabla de pedidos para Supabase
```
