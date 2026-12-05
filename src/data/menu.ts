/**
 * MENÚ INICIAL DE COMANDAS — POLLERÍA CHOMY'S
 * -----------------------------------------------------------------------------
 * ⚠️ Desde que existe la pantalla /carta, la carta real vive en Supabase y se
 * edita desde la app. Este archivo solo se usa:
 *   - en MODO DEMO (sin Supabase), y
 *   - como respaldo si el celular nunca pudo descargar la carta.
 * -----------------------------------------------------------------------------
 * Copiado de la carta virtual (carta-chomys/src/data/carta.ts) con el MISMO
 * formato. Si cambias precios en la carta, puedes copiar los bloques aquí.
 *
 * Diferencia con la carta: aquí bebidas y extras están visibles aunque no
 * tengan precio, porque las meseras igual necesitan anotarlas.
 *
 * - precio: número en soles. `null` = "precio por confirmar" (la caja te avisa).
 * - disponible: false → el botón aparece tachado como "Agotado".
 * - visible: false     → no aparece en la pantalla de la mesera.
 * - cocina: false (en una categoría) → sus productos NO llegan a cocina en
 *   pedidos de mesa: solo se suman a la cuenta. En pedidos para llevar sí
 *   llegan, marcados como "para empacar". Si no se indica, todas las
 *   categorías van a cocina menos "bebidas".
 */

export type Precio = number | null;

export type Variante = {
  nombre: string;
  precio: Precio;
  disponible?: boolean;
};

export type Producto = {
  id: string;
  nombre: string;
  /** Lista de lo que trae (para promociones). */
  incluye?: string[];
  precio?: Precio;
  variantes?: Variante[];
  disponible?: boolean;
  visible?: boolean;
};

export type Categoria = {
  id: string;
  nombre: string;
  visible?: boolean;
  /** ¿Se prepara en cocina? Ver `vaACocina`. */
  cocina?: boolean;
  productos: Producto[];
};

/** ¿Los productos de esta categoría se preparan en cocina? (Bebidas: no, salvo que se cambie en /carta). */
export function vaACocina(c: Categoria): boolean {
  return c.cocina ?? c.id !== "bebidas";
}

export const menu: Categoria[] = [
  {
    id: "pollos",
    nombre: "Pollos",
    productos: [
      {
        id: "pollo-a-la-brasa",
        nombre: "Pollo a la brasa",
        variantes: [
          { nombre: "1/8 de pollo", precio: 12 },
          { nombre: "1/4 de pollo", precio: 17 },
          { nombre: "1/2 pollo", precio: 33 },
          { nombre: "Pollo entero", precio: 64 },
        ],
      },
    ],
  },
  {
    id: "promociones",
    nombre: "Promos",
    productos: [
      { id: "promo-1", nombre: "Promoción 1", incluye: ["1/2 pollo a la brasa", "Gaseosa de 600 ml"], precio: 35 },
      { id: "promo-2", nombre: "Promoción 2", incluye: ["1 pollo a la brasa", "1/4 de pollo a la brasa", "Gaseosa de 1.5 L"], precio: 75 },
      { id: "promo-3", nombre: "Promoción 3", incluye: ["1 pollo a la brasa", "Porción de chaufa", "Gaseosa de 1.5 L"], precio: 75 },
      { id: "promo-4", nombre: "Promoción 4", incluye: ["4 presas de 1/4 de broster", "Gaseosa de 1.5 L"], precio: 93 },
      { id: "promo-5", nombre: "Promoción 5", incluye: ["1 pollo a la brasa", "1/2 pollo a la brasa", "Gaseosa de 2.25 L"], precio: 100 },
    ],
  },
  {
    id: "mostros",
    nombre: "Mostros",
    productos: [
      {
        id: "mostro",
        nombre: "Mostro",
        variantes: [
          { nombre: "1/8 mostrito", precio: 15 },
          { nombre: "1/4 mostro", precio: 20 },
        ],
      },
    ],
  },
  {
    id: "bebidas",
    nombre: "Bebidas",
    cocina: false,
    productos: [
      {
        id: "inca-kola",
        nombre: "Inca Kola",
        variantes: [
          { nombre: "Inca Kola personal", precio: null },
          { nombre: "Inca Kola 1 L", precio: null },
          { nombre: "Inca Kola 1.5 L", precio: null },
          { nombre: "Inca Kola 2.25 L", precio: null },
        ],
      },
      {
        id: "coca-cola",
        nombre: "Coca-Cola",
        variantes: [
          { nombre: "Coca-Cola personal", precio: null },
          { nombre: "Coca-Cola 1 L", precio: null },
          { nombre: "Coca-Cola 1.5 L", precio: null },
          { nombre: "Coca-Cola 2.25 L", precio: null },
        ],
      },
      { id: "agua", nombre: "Agua San Luis", precio: null },
      {
        id: "frugos",
        nombre: "Frugos del Valle",
        variantes: [
          { nombre: "Frugos personal", precio: null },
          { nombre: "Frugos 1 L", precio: null },
        ],
      },
    ],
  },
  {
    id: "extras",
    nombre: "Extras",
    productos: [
      { id: "papas", nombre: "Porción de papas fritas", precio: null },
      { id: "chaufa", nombre: "Porción de arroz chaufa", precio: null },
      { id: "arroz", nombre: "Porción de arroz blanco", precio: null },
      { id: "ensalada", nombre: "Porción de ensalada", precio: null },
      { id: "cremas", nombre: "Cremas adicionales", precio: null },
    ],
  },
];

/** Un botón de la pantalla de la mesera: un producto o una de sus variantes. */
export type Opcion = {
  clave: string;
  categoria: string;
  nombre: string;
  detalle?: string;
  precio: Precio;
  disponible: boolean;
  /** false = no se prepara en cocina (bebidas). */
  cocina: boolean;
};

/** Convierte el menú en botones listos para tocar, agrupados por categoría. */
export function opcionesPorCategoria(carta: Categoria[] = menu): { id: string; nombre: string; opciones: Opcion[] }[] {
  return carta
    .filter((c) => c.visible !== false)
    .map((c) => ({
      id: c.id,
      nombre: c.nombre,
      opciones: c.productos
        .filter((p) => p.visible !== false)
        .flatMap<Opcion>((p) =>
          p.variantes?.length
            ? p.variantes.map((v) => ({
                clave: `${p.id}:${v.nombre}`,
                categoria: c.id,
                nombre: v.nombre,
                precio: v.precio,
                disponible: p.disponible !== false && v.disponible !== false,
                cocina: vaACocina(c),
              }))
            : [
                {
                  clave: p.id,
                  categoria: c.id,
                  nombre: p.nombre,
                  detalle: p.incluye?.join(" · "),
                  precio: p.precio ?? null,
                  disponible: p.disponible !== false,
                  cocina: vaACocina(c),
                },
              ]
        ),
    }))
    .filter((c) => c.opciones.length > 0);
}
