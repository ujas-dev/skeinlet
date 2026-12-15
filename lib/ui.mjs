/**
 * skeinlet CLI presentation layer, zero dependencies.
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

/* ---------------- brand banner ----------------
 * One glyph set and one palette everywhere: the CLI banner, the desktop app and
 * the docs site all use #38bdf8 -> #a78bfa. Keep BRAND_A/BRAND_B in sync with
 * ui/index.html (--accent) and docs/assets/*.svg.
 */
export const BRAND_A = "#38bdf8";
export const BRAND_B = "#a78bfa";
// Keep this in step with the tools() list in server.mjs. test.mjs asserts the
// banner count equals the live tools/list count, so drift fails CI.
export const TOOL_COUNT = 27;

// Half-block pixel face for "SKEINLET" (▀▄█). Sized for an 80-column terminal.
const MARK = [
  "▄▀▀▀▄ █  ▄▀ █▀▀▀▀ ▀▀█▀▀ █▄  █ █     █▀▀▀▀ ▀▀█▀▀",
  "▀▄▄▄  █▄▀   █▄▄▄    █   █ ▀▄█ █     █▄▄▄    █",
  "▄   █ █ ▀▄  █       █   █   █ █     █       █",
  " ▀▀▀  ▀   ▀ ▀▀▀▀▀ ▀▀▀▀▀ ▀   ▀ ▀▀▀▀▀ ▀▀▀▀▀   ▀",
];
const INNER = 58;   // interior width; total row = 60 columns
const PAD = 2;

const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rampAt = (i, n) => {
  const t = n <= 1 ? 0 : i / (n - 1);
  const a = hexRgb(BRAND_A), b = hexRgb(BRAND_B);
  return a.map((v, k) => Math.round(v + (b[k] - v) * t));
};
const center = (s, n) => {
  if (s.length >= n) return s.slice(0, n);
  const left = Math.floor((n - s.length) / 2);
  return " ".repeat(left) + s + " ".repeat(n - s.length - left);
};

/** Build the banner as plain rows; assertion guarantees the box cannot drift. */
export function bannerRows(version, stats = {}) {
  const mw = Math.max(...MARK.map((m) => m.length));
  const tools = stats.tools ?? TOOL_COUNT;
  const packs = stats.packs;
  const deps = stats.deps ?? 0;
  const line1 = `v${version} · local MCP harness · node ${stats.node || process.version}`;
  const line2 = [`${tools} tools`, packs != null ? `${packs} packs` : null, `${deps} deps`, "MIT"]
    .filter(Boolean).join(" · ");

  const head = "─ ◆ skeinlet ";
  const rows = [];
  rows.push({ kind: "border", text: "╭" + head + "─".repeat(INNER - head.length) + "╮" });
  rows.push({ kind: "blank" });
  MARK.forEach((line, i) => {
    rows.push({
      kind: "glyph", rgb: rampAt(i, MARK.length),
      pre: "│" + " ".repeat(PAD),
      mid: center(line.padEnd(mw), INNER - 2 * PAD),
      post: " ".repeat(PAD) + "│",
    });
  });
  rows.push({ kind: "blank" });
  rows.push({ kind: "cyan", pre: "│", mid: ("  " + line1).padEnd(INNER), post: "│" });
  rows.push({ kind: "dim", pre: "│", mid: ("  " + line2).padEnd(INNER), post: "│" });
  rows.push({ kind: "blank" });
  rows.push({ kind: "border", text: "╰" + "─".repeat(INNER) + "╯" });

  const plain = (r) => (r.kind === "border" ? r.text : r.kind === "blank" ? "│" + " ".repeat(INNER) + "│" : r.pre + r.mid + r.post);
  for (const r of rows) {
    if (plain(r).length !== INNER + 2) throw new Error(`banner row is ${plain(r).length} cols, expected ${INNER + 2}`);
  }
  return rows;
}

/** Render one banner row, optionally colourised. */
export function bannerLine(row, color = colorOn()) {
  const wrapRgb = (rgb, s) => (color ? `\x1b[38;2;${rgb[0]};${rgb[1]};${rgb[2]}m${s}\x1b[0m` : s);
  const wrapCode = (code, s) => (color ? `\x1b[${code}m${s}\x1b[0m` : String(s));
  switch (row.kind) {
    case "border": return wrapRgb(hexRgb(BRAND_B), row.text);
    case "blank": return "│" + " ".repeat(INNER) + "│";
    case "glyph": return row.pre + wrapRgb(row.rgb, row.mid) + row.post;
    case "cyan": return row.pre + wrapCode(36, row.mid) + row.post;
    case "dim": return row.pre + wrapCode(2, row.mid) + row.post;
    default: return String(row.text || "");
  }
}

export function banner(version, stats = {}) {
  console.log("");
  for (const row of bannerRows(version, stats)) console.log(bannerLine(row));
  console.log("");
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
