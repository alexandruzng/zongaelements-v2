/* Piezas compartidas: datos en user_data, validaciones y tipo de cambio. */

export type Ctx = { token: string; userId: string };
export type Tool = {
  name: string; title: string; description: string;
  inputSchema: Record<string, unknown>;
  annotations: Record<string, boolean>;
  run: (args: any, ctx: Ctx) => Promise<unknown>;
};
/* error cuyo texto se le enseña a Claude para que pueda corregirse */
export class UserError extends Error {}
export const fail = (m: string): never => { throw new UserError(m); };

export const env = (k: string) => Deno.env.get(k) || "";

/* ---------- datos ---------- */
const rest = (ctx: Ctx, path: string, init: RequestInit = {}) =>
  fetch(`${env("SUPABASE_URL")}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: env("SUPABASE_ANON_KEY"), authorization: `Bearer ${ctx.token}`, "content-type": "application/json", ...(init.headers || {}) },
  });

async function readRow(ctx: Ctx, tool: string): Promise<{ data: any; updated_at: string } | null> {
  const r = await rest(ctx, `user_data?select=data,updated_at&tool=eq.${tool}&user_id=eq.${ctx.userId}`);
  if (!r.ok) throw new Error(`leer ${tool}: ${r.status} ${await r.text()}`);
  return (await r.json())[0] || null;
}

type Shape = { tool: "finance" | "profit"; fresh: () => any; fix: (s: any) => any };

function parseState(shape: Shape, row: { data: any } | null) {
  const d = row?.data;
  if (!d || (typeof d === "object" && !Object.keys(d).length)) return shape.fresh();
  // si el formato no es el esperado, no se toca nada: la web lo daría por vacío
  if (d.v !== 1) fail("Los datos guardados tienen un formato que esta conexión no conoce. No se ha cambiado nada.");
  return shape.fix(structuredClone(d));
}

export async function readState(ctx: Ctx, shape: Shape) {
  return parseState(shape, await readRow(ctx, shape.tool));
}

export async function backup(ctx: Ctx, tool: string) {
  const r = await rest(ctx, "rpc/add_backup", { method: "POST", body: JSON.stringify({ p_tool: tool }) });
  if (!r.ok) throw new Error(`copia ${tool}: ${r.status} ${await r.text()}`);
  await r.body?.cancel();
}

/* Lee, cambia y guarda. Solo guarda si nadie ha guardado entre medias
   (mismo updated_at); si alguien lo ha hecho, vuelve a leer y repite. */
export async function mutate<T>(ctx: Ctx, shape: Shape, change: (s: any) => T, opts: { backup?: boolean } = {}): Promise<T> {
  let copied = false;
  for (let i = 0; i < 4; i++) {
    const row = await readRow(ctx, shape.tool);
    const state = parseState(shape, row);
    const out = change(state);
    if (JSON.stringify(state).length > 3_000_000) fail("Los datos de esta herramienta ya son demasiado grandes. No se ha guardado nada.");
    if (opts.backup && row && !copied) { await backup(ctx, shape.tool); copied = true; }
    const r = row
      ? await rest(ctx, `user_data?user_id=eq.${ctx.userId}&tool=eq.${shape.tool}&updated_at=eq.${encodeURIComponent(row.updated_at)}`,
        { method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify({ data: state }) })
      : await rest(ctx, "user_data",
        { method: "POST", headers: { prefer: "return=representation" }, body: JSON.stringify({ user_id: ctx.userId, tool: shape.tool, data: state }) });
    if (r.status === 409) { await r.body?.cancel(); continue; }
    if (!r.ok) throw new Error(`guardar ${shape.tool}: ${r.status} ${await r.text()}`);
    if ((await r.json()).length) return out;
  }
  return fail("Los datos se están cambiando desde otro dispositivo. Vuelve a intentarlo en unos segundos.");
}

/* ---------- validaciones ---------- */
export const todayIso = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest" }).format(new Date());

export function date(v: unknown, field = "fecha"): string {
  const s = String(v ?? "");
  const d = new Date(`${s}T00:00:00Z`);
  if (!/^\d{4}-\d\d-\d\d$/.test(s) || isNaN(+d) || d.toISOString().slice(0, 10) !== s || s < "2000-01-01" || s > "2100-12-31")
    fail(`«${field}» debe ser una fecha real en formato AAAA-MM-DD (recibido: ${s || "nada"}).`);
  return s;
}
export function amount(v: unknown, field: string, allowZero = false): number {
  const x = typeof v === "number" ? v : NaN;
  if (!isFinite(x) || x < 0 || (!allowZero && x < 0.005) || x > 1e9) fail(`«${field}» debe ser un número ${allowZero ? "de 0 o más" : "mayor que 0"}.`);
  return Math.round(x * 100) / 100;
}
export function text(v: unknown, field: string, max: number, min = 2): string {
  const s = String(v ?? "").trim();
  if (s.length < min || s.length > max) fail(`«${field}» debe tener entre ${min} y ${max} caracteres.`);
  return s;
}
export const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
export const round = (x: number) => Math.round(x * 100) / 100;
export const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join("");

/* ---------- tipo de cambio EUR → RON (BCE) ---------- */
export async function rateFor(d: string, fallback?: number): Promise<number> {
  const urls = [
    `https://api.frankfurter.dev/v1/${d < todayIso() ? d : "latest"}?base=EUR&symbols=RON`,
    "https://open.er-api.com/v6/latest/EUR",
  ];
  for (const u of urls) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(5000) });
      const x = r.ok ? (await r.json())?.rates?.RON : null;
      if (x > 0) return x;
    } catch { /* probar el siguiente */ }
  }
  return fallback && fallback > 0 ? fallback : 5.0;
}
