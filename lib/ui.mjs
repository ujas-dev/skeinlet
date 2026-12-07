/**
 * skeinlet CLI presentation layer — zero dependencies.
 * Visual grammar mirrors OmniRoute: figlet banner, cyan headings,
 * green ✔ / red ✖ / yellow ⚠, dim hints, and | … | grid tables.
 */
const colorOn = () => !process.env.NO_COLOR &&
  (process.env.FORCE_COLOR ? process.env.FORCE_COLOR !== "0" : !!process.stdout.isTTY);

const wrap = (code) => (s) => (colorOn() ? `\x1b[${code}m${s}\x1b[0m` : String(s));
export const bold = wrap("1");
export const dim = wrap("2");
export const cyan = wrap("36");
export const green = wrap("32");
export const yellow = wrap("33");
export const red = wrap("31");

const ART = [
  "",
  "  ____    _  __  _____   ___   _   _   _       _____   _____",
  " / ___|  | |/ / | ____| |_ _| | \\ | | | |     | ____| |_   _|",
  " \\___ \\  | ' /  |  _|    | |  |  \\| | | |     |  _|     | |",
  "  ___) | | . \\  | |___   | |  | |\\  | | |___  | |___    | |",
  " |____/  |_|\\_\\ |_____| |___| |_| \\_| |_____| |_____|   |_|"
].join("\n");

export function banner(version) {
  console.log("\n" + cyan(ART) + "\n");
  console.log(dim(`  v${version} · local MCP harness · zero dependencies\n`));
}

export function heading(title) {
  console.log("\n" + bold(cyan(title)) + "\n");
}

export function ok(msg) { console.log(green("✔ ") + msg); }
export function bad(msg) { console.error(red("✖ ") + msg); }
export function warn(msg) { console.warn(yellow("⚠ ") + msg); }
export function info(msg) { console.log(dim(msg)); }
export function hint(cmd) { console.log("  " + cyan(cmd)); }

export function kv(label, value) {
  console.log(`  ${bold(label + ":")} ${value}`);
}

export function bullet(label, value) {
  console.log("  " + dim("•") + ` ${bold(label)} ${value}`);
}

function cell(v) { return v == null ? "" : String(v); }

export function table(rows, cols) {
  if (!rows || rows.length === 0) { console.log(dim("(empty)")); return; }
  const widths = cols.map((c) => {
    const maxData = rows.reduce((m, r) => Math.max(m, cell(c.value ? c.value(r) : r[c.key]).length), 0);
    return c.width ? Math.max(c.width, 1) : Math.max(c.header.length, maxData);
  });
  const sep = widths.map((w) => "-".repeat(w + 2)).join("-+-");
  const line = (cells, head) => "|" + cells.map((value, i) => {
    const col = cols[i];
    let t = cell(value);
    if (t.length > widths[i]) t = t.slice(0, Math.max(0, widths[i] - 1)) + "…";
    const padded = t + " ".repeat(Math.max(0, widths[i] - t.length));
    if (head) return ` ${cyan(padded)} `;
    return ` ${col && col.color ? col.color(padded) : padded} `;
  }).join("|") + "|";
  const out = [sep, line(cols.map((c) => c.header), true), sep];
  for (const r of rows) out.push(line(cols.map((c) => (c.value ? c.value(r) : r[c.key])), false));
  out.push(sep);
  console.log(out.join("\n"));
}

export function emit(data, opts = {}, cols = null) {
  const format = opts.output || (opts.json ? "json" : (!process.stdout.isTTY ? "json" : "table"));
  if (format === "json") { console.log(JSON.stringify(data, null, 2)); return; }
  if (format === "jsonl") {
    const rows = Array.isArray(data) ? data : [data];
    for (const r of rows) console.log(JSON.stringify(r));
    return;
  }
  if (format === "csv") {
    const rows = Array.isArray(data) ? data : [data];
    const keys = cols ? cols.map((c) => c.key) : Object.keys(rows[0] || {});
    console.log((cols ? cols.map((c) => c.header) : keys).join(","));
    for (const r of rows) console.log(keys.map((k) => JSON.stringify(r[k] ?? "")).join(","));
    return;
  }
  if (cols) table(Array.isArray(data) ? data : [data], cols);
  else console.log(JSON.stringify(data, null, 2));
}

export function isJson(opts) { return !!(opts && (opts.json || opts.output === "json")); }
