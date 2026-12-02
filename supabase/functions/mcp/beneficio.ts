/* Calendario de Beneficio. Mismo formato que web/herramientas/beneficio.html:
   S = { v:1, currency, products:[{ id, name, photo }],
         data:{ productId:{ "AAAA-MM-DD":{ product, ad, commission, earnings, orders } } } }
   Importes en euros, guardados como texto (igual que el formulario). */
import { amount, date, fail, mutate, norm, rid, readState, round, text, Tool } from "./comun.ts";

const shape = {
  tool: "profit" as const,
  fresh: () => ({ v: 1, currency: "EUR", products: [], data: {} }),
  fix: (s: any) => { s.products = Array.isArray(s.products) ? s.products : []; s.data = s.data || {}; return s; },
};
const FIELDS: [arg: string, key: string][] = [["ingresos", "earnings"], ["coste_producto", "product"], ["anuncios", "ad"], ["comisiones", "commission"], ["pedidos", "orders"]];

const n = (v: unknown) => { const x = parseFloat(String(v)); return isFinite(x) ? x : 0; };
function find(s: any, v: unknown) {
  const q = norm(String(v ?? ""));
  return s.products.find((p: any) => p.id === v) || s.products.find((p: any) => norm(p.name) === q) ||
    fail(`No existe el producto «${v}». Productos: ${s.products.map((p: any) => p.name).join(", ") || "ninguno todavía"}. Usa beneficio_crear_producto si es nuevo.`);
}
function day(e: any) {
  const ingresos = n(e?.earnings), coste_producto = n(e?.product), anuncios = n(e?.ad), comisiones = n(e?.commission), pedidos = n(e?.orders);
  return { ingresos, coste_producto, anuncios, comisiones, pedidos, beneficio: round(ingresos - coste_producto - anuncios - comisiones) };
}

const FECHA = { type: "string", description: "AAAA-MM-DD" };
const NUM = { type: "number", minimum: 0 };
const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: "object", properties, required, additionalProperties: false });
const READ = { readOnlyHint: true, openWorldHint: false };
const ADD = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
const CHANGE = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };

export const beneficio: Tool[] = [
  {
    name: "beneficio_resumen", title: "Ver beneficio", annotations: READ,
    description: "Resumen del Calendario de Beneficio (euros): totales por producto y, si se pide un producto, cada día. Sin fechas incluye todo.",
    inputSchema: obj({ producto: { type: "string" }, desde: FECHA, hasta: FECHA }),
    run: async (a, ctx) => {
      const s = await readState(ctx, shape);
      const from = a.desde ? date(a.desde, "desde") : "", to = a.hasta ? date(a.hasta, "hasta") : "";
      const list = a.producto ? [find(s, a.producto)] : s.products;
      return {
        productos: list.map((p: any) => {
          const days = Object.entries(s.data[p.id] || {}).filter(([d]) => (!from || d >= from) && (!to || d <= to)).sort(([x], [y]) => x.localeCompare(y)).map(([d, e]) => ({ fecha: d, ...day(e) }));
          const sum = (k: string) => round(days.reduce((t, d: any) => t + d[k], 0));
          return { producto: p.name, dias_con_datos: days.length, ingresos: sum("ingresos"), coste_producto: sum("coste_producto"), anuncios: sum("anuncios"), comisiones: sum("comisiones"), pedidos: sum("pedidos"), beneficio: sum("beneficio"), ...(a.producto ? { dias: days.slice(-120) } : {}) };
        }),
      };
    },
  },
  {
    name: "beneficio_apuntar_dia", title: "Apuntar un día", annotations: CHANGE,
    description: "Guarda las cifras de un producto en un día, en EUROS. Solo cambia los campos enviados; los demás se conservan. Con sumar=true se suman a lo que ya hubiera. Si las cifras vienen en otra moneda, pide la conversión a la persona.",
    inputSchema: obj({ producto: { type: "string" }, fecha: FECHA, ingresos: NUM, coste_producto: NUM, anuncios: NUM, comisiones: NUM, pedidos: { type: "integer", minimum: 0 }, sumar: { type: "boolean" } }, ["producto", "fecha"]),
    run: (a, ctx) => {
      const d = date(a.fecha);
      const given = FIELDS.filter(([k]) => a[k] !== undefined).map(([k, key]) => [key, amount(a[k], k, true)] as [string, number]);
      if (!given.length) fail("Envía al menos una cifra: ingresos, coste_producto, anuncios, comisiones o pedidos.");
      return mutate(ctx, shape, (s) => {
        const p = find(s, a.producto);
        const days = s.data[p.id] = s.data[p.id] || {};
        const was = days[d] ? day(days[d]) : null;
        const e = { product: "", ad: "", commission: "", earnings: "", orders: "", ...(days[d] || {}) };
        for (const [key, v] of given) e[key] = String(a.sumar ? round(n(e[key]) + v) : v);
        days[d] = e;
        return { producto: p.name, fecha: d, antes: was, ahora: day(e) };
      }, { backup: true });
    },
  },
  {
    name: "beneficio_borrar_dia", title: "Borrar un día", annotations: CHANGE,
    description: "Borra las cifras de un producto en un día. Confirma antes con la persona.",
    inputSchema: obj({ producto: { type: "string" }, fecha: FECHA }, ["producto", "fecha"]),
    run: (a, ctx) => {
      const d = date(a.fecha);
      return mutate(ctx, shape, (s) => {
        const p = find(s, a.producto), e = s.data[p.id]?.[d] || fail("Ese día no tiene datos.");
        delete s.data[p.id][d];
        return { producto: p.name, fecha: d, borrado: day(e) };
      }, { backup: true });
    },
  },
  {
    name: "beneficio_crear_producto", title: "Crear producto", annotations: ADD,
    description: "Añade un producto al Calendario de Beneficio (sin foto; se puede poner desde la web).",
    inputSchema: obj({ nombre: { type: "string", maxLength: 60 } }, ["nombre"]),
    run: (a, ctx) => mutate(ctx, shape, (s) => {
      const name = text(a.nombre, "nombre", 60);
      if (s.products.some((p: any) => norm(p.name) === norm(name))) fail(`El producto «${name}» ya existe.`);
      const id = "p" + rid();
      s.products.push({ id, name, photo: "" });
      s.data[id] = {};
      return { creado: name };
    }),
  },
];
