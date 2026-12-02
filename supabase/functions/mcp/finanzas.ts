/* Herramientas de Finanzas. Mismo formato que web/herramientas/finanzas.html:
   S.tx = [{ id, ts, d, t:"exp"|"inc", c, n, a, cu:"EUR"|"RON", r }] */
import { amount, date, fail, mutate, norm, rateFor, readState, rid, round, text, Tool, todayIso } from "./comun.ts";

const shape = {
  tool: "finance" as const,
  fresh: () => ({ v: 1, settings: { sound: true, name: "", whims: ["ocio", "compras"] }, tx: [], goals: [], subs: [], budgets: { comida: 400, transporte: 120, hogar: 900 }, cats: { over: {}, del: [], custom: [] }, ach: {}, flags: {}, lastDate: null }),
  fix: (s: any) => {
    s.tx = s.tx || []; s.cats = s.cats || {};
    s.cats.over = s.cats.over || {}; s.cats.del = s.cats.del || []; s.cats.custom = s.cats.custom || [];
    return s;
  },
};

const DEF: { id: string; type: string; names: string[] }[] = [
  { id: "comida", type: "exp", names: ["Comida", "Food", "Mâncare"] },
  { id: "transporte", type: "exp", names: ["Transporte", "Transport"] },
  { id: "hogar", type: "exp", names: ["Hogar", "Home", "Casă"] },
  { id: "ocio", type: "exp", names: ["Ocio", "Leisure", "Distracție"] },
  { id: "salud", type: "exp", names: ["Salud", "Health", "Sănătate"] },
  { id: "compras", type: "exp", names: ["Compras", "Shopping", "Cumpărături"] },
  { id: "suscripciones", type: "exp", names: ["Suscripciones", "Subscriptions", "Abonamente"] },
  { id: "otros", type: "both", names: ["Otros", "Other", "Altele"] },
  { id: "sueldo", type: "inc", names: ["Sueldo", "Salary", "Salariu"] },
  { id: "freelance", type: "inc", names: ["Freelance"] },
  { id: "regalo", type: "inc", names: ["Regalo", "Gift", "Cadou"] },
];
type Cat = { id: string; type: string; name: string; names: string[] };
function cats(s: any): Cat[] {
  const del = new Set(s.cats.del);
  return [
    ...DEF.filter((c) => !del.has(c.id)).map((c) => {
      const o = s.cats.over[c.id] || {}, type = o.type || c.type, name = o.name || c.names[0];
      return { id: c.id, type, name, names: o.name ? [o.name] : c.names };
    }),
    ...s.cats.custom.map((c: any) => ({ id: c.id, type: c.type, name: c.name, names: [c.name] })),
  ];
}
const fits = (c: Cat, t: string) => c.type === t || c.type === "both";
function findCat(s: any, v: unknown, t: string): string {
  if (v === undefined || v === null || v === "") return "otros";
  const q = norm(String(v));
  const list = cats(s).filter((c) => fits(c, t));
  const hit = list.find((c) => c.id === v) || list.find((c) => c.names.some((n) => norm(n) === q));
  return hit ? hit.id : fail(`No existe la categoría «${v}» para ${t === "inc" ? "ingresos" : "gastos"}. Disponibles: ${list.map((c) => c.name).join(", ")}. Usa crear_categoria si hace falta una nueva.`);
}
const kind = (v: unknown) => v === "gasto" ? "exp" : v === "ingreso" ? "inc" : fail("«tipo» debe ser «gasto» o «ingreso».");
const money = (v: unknown) => v === undefined ? "EUR" : v === "EUR" || v === "RON" ? v : fail("«moneda» debe ser EUR o RON.");
const eur = (x: any) => x.cu === "RON" ? x.a / x.r : x.a;
const lastRate = (s: any) => [...s.tx].reverse().find((x: any) => x.r > 0)?.r;

function view(s: any, x: any) {
  const c = cats(s).find((c) => c.id === x.c);
  return { id: x.id, fecha: x.d, tipo: x.t === "inc" ? "ingreso" : "gasto", concepto: x.n, importe: x.a, moneda: x.cu, importe_eur: round(eur(x)), categoria: c ? c.name : "Otros" };
}
function totals(list: any[]) {
  let i = 0, g = 0;
  for (const x of list) x.t === "inc" ? i += eur(x) : g += eur(x);
  return { ingresos_eur: round(i), gastos_eur: round(g), balance_eur: round(i - g), movimientos: list.length };
}
function filter(s: any, a: any) {
  const from = a.desde ? date(a.desde, "desde") : "", to = a.hasta ? date(a.hasta, "hasta") : "";
  const t = a.tipo ? kind(a.tipo) : "";
  const q = a.texto ? norm(String(a.texto)) : "";
  const c = a.categoria ? norm(String(a.categoria)) : "";
  const ids = c ? new Set(cats(s).filter((k) => k.id === a.categoria || k.names.some((n) => norm(n) === c)).map((k) => k.id)) : null;
  if (ids && !ids.size) fail(`No existe la categoría «${a.categoria}».`);
  return s.tx.filter((x: any) => (!from || x.d >= from) && (!to || x.d <= to) && (!t || x.t === t) && (!ids || ids.has(x.c)) && (!q || norm(x.n).includes(q)));
}

const FECHA = { type: "string", description: "AAAA-MM-DD" };
const TIPO = { type: "string", enum: ["gasto", "ingreso"] };
const MONEDA = { type: "string", enum: ["EUR", "RON"], description: "Por defecto EUR. RON = leu rumano." };
const FILTROS = { desde: FECHA, hasta: FECHA, tipo: TIPO, categoria: { type: "string" }, texto: { type: "string", description: "Busca dentro del concepto" } };
const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: "object", properties, required, additionalProperties: false });
const READ = { readOnlyHint: true, openWorldHint: false };
const ADD = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
const CHANGE = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };

export const finanzas: Tool[] = [
  {
    name: "finanzas_categorias", title: "Ver categorías de Finanzas", annotations: READ,
    description: "Lista las categorías de gastos e ingresos de Finanzas.",
    inputSchema: obj({}),
    run: async (_a, ctx) => cats(await readState(ctx, shape)).map((c) => ({ nombre: c.name, para: c.type === "exp" ? "gastos" : c.type === "inc" ? "ingresos" : "ambos" })),
  },
  {
    name: "finanzas_resumen", title: "Resumen de Finanzas", annotations: READ,
    description: "Totales de ingresos, gastos y balance en euros, desglosados por categoría. Sin fechas, usa el mes actual.",
    inputSchema: obj({ desde: FECHA, hasta: FECHA }),
    run: async (a, ctx) => {
      const s = await readState(ctx, shape);
      const range = a.desde || a.hasta ? a : { desde: todayIso().slice(0, 8) + "01", hasta: todayIso().slice(0, 8) + new Date(Date.UTC(+todayIso().slice(0, 4), +todayIso().slice(5, 7), 0)).getUTCDate() };
      const list = filter(s, range);
      const by: Record<string, number> = {};
      for (const x of list) { const v = view(s, x); const k = `${v.tipo}: ${v.categoria}`; by[k] = round((by[k] || 0) + eur(x)); }
      return { desde: range.desde || null, hasta: range.hasta || null, ...totals(list), por_categoria_eur: by };
    },
  },
  {
    name: "finanzas_movimientos", title: "Ver movimientos", annotations: READ,
    description: "Lista ingresos y gastos, del más reciente al más antiguo, con filtros opcionales. Devuelve el id de cada uno para poder editarlo o borrarlo.",
    inputSchema: obj({ ...FILTROS, limite: { type: "integer", minimum: 1, maximum: 200 } }),
    run: async (a, ctx) => {
      const s = await readState(ctx, shape);
      const list = filter(s, a).sort((x: any, y: any) => y.d.localeCompare(x.d) || (y.ts || 0) - (x.ts || 0));
      return { totales: totals(list), movimientos: list.slice(0, Math.min(200, Math.max(1, a.limite || 50))).map((x: any) => view(s, x)) };
    },
  },
  {
    name: "finanzas_anadir", title: "Apuntar gastos o ingresos", annotations: ADD,
    description: `Apunta uno o varios movimientos en Finanzas. Si la persona no dice la fecha, usa la de hoy. No inventes importes: si falta alguno, pregúntalo.`,
    inputSchema: obj({
      movimientos: {
        type: "array", minItems: 1, maxItems: 50,
        items: obj({ tipo: TIPO, importe: { type: "number", exclusiveMinimum: 0 }, concepto: { type: "string", maxLength: 60 }, fecha: FECHA, categoria: { type: "string", description: "Nombre de la categoría; por defecto Otros" }, moneda: MONEDA }, ["tipo", "importe", "concepto", "fecha"]),
      },
    }, ["movimientos"]),
    run: async (a, ctx) => {
      if (!Array.isArray(a.movimientos) || !a.movimientos.length || a.movimientos.length > 50) fail("Envía entre 1 y 50 movimientos.");
      const before = await readState(ctx, shape);
      const recs: any[] = [];
      for (const m of a.movimientos) {
        const d = date(m.fecha), t = kind(m.tipo);
        recs.push({ id: rid(), ts: Date.now(), d, t, c: findCat(before, m.categoria, t), n: text(m.concepto, "concepto", 60), a: amount(m.importe, "importe"), cu: money(m.moneda), r: await rateFor(d, lastRate(before)) });
      }
      return await mutate(ctx, shape, (s) => {
        const repes = recs.filter((n) => s.tx.some((x: any) => x.d === n.d && x.t === n.t && x.a === n.a && x.cu === n.cu && norm(x.n) === norm(n.n)));
        s.tx.push(...recs.map((x) => ({ ...x })));
        return {
          guardados: recs.map((x) => view(s, x)),
          ...(repes.length ? { aviso: `Ya había movimientos iguales (misma fecha, importe y concepto) para: ${repes.map((x) => x.n).join(", ")}. Pregunta si son duplicados.` } : {}),
        };
      });
    },
  },
  {
    name: "finanzas_editar", title: "Corregir un movimiento", annotations: CHANGE,
    description: "Cambia un gasto o ingreso ya apuntado. Envía solo los campos que cambian. El id sale de finanzas_movimientos.",
    inputSchema: obj({ id: { type: "string" }, tipo: TIPO, importe: { type: "number", exclusiveMinimum: 0 }, concepto: { type: "string", maxLength: 60 }, fecha: FECHA, categoria: { type: "string" }, moneda: MONEDA }, ["id"]),
    run: async (a, ctx) => {
      const before = await readState(ctx, shape);
      const old = before.tx.find((x: any) => x.id === a.id) || fail("No hay ningún movimiento con ese id.");
      const rate = a.fecha && a.fecha !== old.d ? await rateFor(date(a.fecha), lastRate(before)) : null;
      return await mutate(ctx, shape, (s) => {
        const x = s.tx.find((y: any) => y.id === a.id) || fail("Ese movimiento ya no existe.");
        const was = view(s, x);
        const t = a.tipo !== undefined ? kind(a.tipo) : x.t;
        if (a.categoria !== undefined) x.c = findCat(s, a.categoria, t);
        else if (t !== x.t && !cats(s).some((c) => c.id === x.c && fits(c, t))) x.c = "otros";
        x.t = t;
        if (a.importe !== undefined) x.a = amount(a.importe, "importe");
        if (a.concepto !== undefined) x.n = text(a.concepto, "concepto", 60);
        if (a.moneda !== undefined) x.cu = money(a.moneda);
        if (a.fecha !== undefined) x.d = date(a.fecha);
        if (rate) x.r = rate;
        return { antes: was, ahora: view(s, x) };
      }, { backup: true });
    },
  },
  {
    name: "finanzas_borrar", title: "Borrar un movimiento", annotations: CHANGE,
    description: "Borra un gasto o ingreso. Confirma antes con la persona cuál se va a borrar.",
    inputSchema: obj({ id: { type: "string" } }, ["id"]),
    run: (a, ctx) => mutate(ctx, shape, (s) => {
      const i = s.tx.findIndex((x: any) => x.id === a.id);
      if (i < 0) fail("No hay ningún movimiento con ese id.");
      return { borrado: view(s, s.tx.splice(i, 1)[0]) };
    }, { backup: true }),
  },
  {
    name: "finanzas_crear_categoria", title: "Crear categoría", annotations: ADD,
    description: "Crea una categoría nueva en Finanzas (por ejemplo «Meta Ads»).",
    inputSchema: obj({ nombre: { type: "string", maxLength: 24 }, tipo: TIPO }, ["nombre", "tipo"]),
    run: (a, ctx) => mutate(ctx, shape, (s) => {
      const name = text(a.nombre, "nombre", 24), t = kind(a.tipo);
      if (cats(s).some((c) => fits(c, t) && c.names.some((n) => norm(n) === norm(name)))) fail(`La categoría «${name}» ya existe.`);
      s.cats.custom.push({ id: "c_" + rid(), type: t, name, color: t === "inc" ? "#22C55E" : "#2F5BFF", icon: t === "inc" ? "trend" : "megaphone" });
      return { creada: name };
    }),
  },
];
