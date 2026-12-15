#!/usr/bin/env node
/**
 * skeinlet MCP server, Node stdlib only (no npm).
 * TRANSPORT=http PORT=9999 HOST=127.0.0.1
 * CATALOG_DIR, OVERLAY_DIR, STATE_DIR, DISABLED_PACKS
 */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { registerAll as regAll, probeClients } from "./lib/clients.mjs";
import { bannerRows, bannerLine } from "./lib/ui.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const DATA_HOME = process.env.SKEINLET_HOME || path.join(os.homedir(), ".skeinlet");
const DATA_SOURCE = process.env.SKEINLET_SOURCE || ROOT;
const CATALOG = process.env.CATALOG_DIR || path.join(DATA_SOURCE, "catalog");
const OVERLAY = process.env.OVERLAY_DIR || path.join(DATA_HOME, "overlay");
const STATE = process.env.STATE_DIR || path.join(DATA_HOME, "state");
const LOG_FILE = path.join(STATE, "server.log");
const UI_FILE = path.join(ROOT, "ui", "index.html");
const VERSION = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version || "0.1.0"; }
  catch { return "0.1.0"; }
})();
const PORT = parseInt(process.env.PORT || "9999", 10);
const HOST = process.env.HOST || "127.0.0.1";
const TRANSPORT = (process.env.TRANSPORT || "http").toLowerCase();
const started = Date.now();
const PID = process.pid;
const METRIC_WINDOW = 180;
const metricSamples = [];
function sampleMetrics() {
  const mem = process.memoryUsage();
  metricSamples.push({
    t: Date.now(),
    cpu: cpuPercent(),
    rss: rss(),
    heap: Math.round(mem.heapUsed / 1048576),
    heapTotal: Math.round(mem.heapTotal / 1048576),
    external: Math.round(mem.external / 1048576),
  });
  if (metricSamples.length > METRIC_WINDOW) metricSamples.shift();
}
const disabled = new Set(String(process.env.DISABLED_PACKS || "").split(",").map((s) => s.trim()).filter(Boolean));

function mkdirp(p) { fs.mkdirSync(p, { recursive: true }); }
function read(p) { try { return fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""); } catch { return null; } }
function safeJoin(root, ...parts) {
  const base = path.resolve(root);
  const t = path.resolve(root, ...parts);
  return t === base || t.startsWith(base + path.sep) ? t : null;
}
function parseFm(content) {
  const m = content?.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) return { data: {}, body: content || "" };
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const x = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (x) data[x[1]] = x[2].replace(/^['"]|['"]$/g, "");
  }
  return { data, body: content.slice(m[0].length) };
}
function listMd(dir) {
  try { return fs.readdirSync(dir).filter((f) => f.endsWith(".md") || f.endsWith(".yaml") || f.endsWith(".yml")).sort(); }
  catch { return []; }
}
function listDirs(dir) {
  try { return fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort(); }
  catch { return []; }
}

function loadKind(kind) {
  const rows = new Map();
  const ingest = (base, source) => {
    if (kind === "skill") {
      for (const name of listDirs(path.join(base, "skills"))) {
        if (disabled.has("skill:" + name) || disabled.has(name)) continue;
        const fp = path.join(base, "skills", name, "SKILL.md");
        const c = read(fp); if (!c) continue;
        const { data } = parseFm(c);
        rows.set(name, { kind, name, description: data.description || "", path: fp, source });
      }
    } else if (kind === "agent" || kind === "command" || kind === "rule") {
      const folder = kind === "agent" ? "agents" : kind === "command" ? "commands" : "rules";
      const ext = ".md";
      for (const f of listMd(path.join(base, folder)).filter((x) => x.endsWith(ext))) {
        const name = f.replace(/\.md$/, "");
        if (disabled.has(kind + ":" + name) || disabled.has(name)) continue;
        const fp = path.join(base, folder, f);
        const c = read(fp); if (!c) continue;
        const { data } = parseFm(c);
        rows.set(name, { kind, name, description: data.description || "", path: fp, source });
      }
    } else if (kind === "workflow") {
      for (const f of listMd(path.join(base, "workflows"))) {
        const name = f.replace(/\.(yaml|yml)$/, "");
        if (disabled.has("workflow:" + name) || disabled.has(name)) continue;
        const fp = path.join(base, "workflows", f);
        const c = read(fp); if (!c) continue;
        const m = c.match(/^description:\s*(.*)$/m);
        rows.set(name, { kind, name, description: (m && m[1]) || "", path: fp, source });
      }
    }
  };
  ingest(CATALOG, "core");
  ingest(OVERLAY, "overlay");
  return [...rows.values()];
}

/* The catalog used to be re-read from disk on every call. On a network or WSL
   mount each stat and read costs milliseconds, so 138 files took over a second
   and concurrent requests queued behind it. It is now cached for a short window
   and invalidated immediately whenever a pack changes through the API. A change
   made directly on disk is picked up within CAT_TTL_MS. */
const CAT_TTL_MS = process.env.SKEINLET_CATALOG_TTL_MS !== undefined
  ? Math.max(0, Number(process.env.SKEINLET_CATALOG_TTL_MS) || 0)
  : 5000;
/* A TTL of 0 disables caching entirely, which is what the test suite uses so it
   always exercises a cold catalog. The perf assertions in test.mjs run against
   the default TTL in a second pass. */
let CAT_CACHE = null;
let CAT_AT = 0;
function invalidateCatalog() { CAT_CACHE = null; CAT_AT = 0; }
function catalog() {
  const now = Date.now();
  if (CAT_CACHE && now - CAT_AT < CAT_TTL_MS) return CAT_CACHE;
  CAT_CACHE = {
    agents: loadKind("agent"),
    skills: loadKind("skill"),
    commands: loadKind("command"),
    rules: loadKind("rule"),
    workflows: loadKind("workflow"),
  };
  CAT_AT = now;
  return CAT_CACHE;
}

/* getBody used to call loadKind() directly, which reloaded every pack from disk
   on each call. auto_orchestrate calls it once per candidate skill, so a single
   plan cost about a second. It now reads from the cached catalog and only does
   one file read for the body. */
function getBody(kind, name) {
  const k = kind === "agents" ? "agent" : kind === "skills" ? "skill" : kind === "commands" ? "command" : kind === "workflows" ? "workflow" : kind === "rules" ? "rule" : kind;
  const bucket = k === "agent" ? "agents" : k === "skill" ? "skills" : k === "command" ? "commands" : k === "workflow" ? "workflows" : k === "rule" ? "rules" : null;
  if (!bucket) return null;
  const row = catalog()[bucket].find((r) => r.name === name);
  if (!row) return null;
  return { ...row, body: read(row.path) };
}

function classify(q) {
  const t = (q || "").toLowerCase();
  const set = new Set(t.split(/[^a-z0-9]+/).filter(Boolean));
  const cnt = (arr) => { let n = 0; for (const w of arr) if (set.has(w)) n++; return n; };
  const hasPhrase = (arr) => arr.some((p) => t.includes(p));

  const strongFix = cnt(["fix","fixed","fixes","bug","bugs","crash","crashes","crashed","broken","panic","exception","exceptions","reproduce","repro","debug","stacktrace","fail","fails","failing","failed","regression","regressions","hang","hangs","freeze","freezes"]);
  // "write" builds a doc but does not build a haiku, so it is tracked separately.
  const buildImperative = cnt(["build","implement","create","add","develop","refactor","migrate","ship","scaffold","generate","design","port","rewrite","integrate","upgrade","setup","wire"]);
  const buildVerb = buildImperative + cnt(["write"]);
  const improve = cnt(["improve","improves","improving","evolve","harness","self-improve","optimize","optimise","tune","routing","telemetry","retro","better","faster","cleaner","polish","nicer"]);
  const verify = cnt(["review","verify","audit","check","test","tests","testing","validate","validation","lint","qa","coverage"]);
  // Short creative artefacts are answered in one shot, not routed into a build pipeline.
  const creative = cnt(["haiku","poem","poems","story","joke","jokes","song","lyrics","limerick","rhyme","caption","tweet","slogan","tagline","pun","riddle"]);
  // A question about broken behaviour is a defect report even when it opens with "why".
  const debugPhrase = hasPhrase(["why does","why is","why isn't","why did","not working","doesn't work","does not work","returns nothing","return nothing","no results","stopped working"]);

  if (creative > 0 && strongFix === 0 && buildImperative === 0) return { mode: "SOLO", workflow: "accuracy-gate", skills: ["route-and-plan", "token-budget", "evidence-claims"] };
  if (strongFix > 0 && strongFix >= buildVerb) return { mode: "FIX", workflow: "fix-defect", skills: ["tdd-loop", "evidence-claims", "minimal-diff"] };
  if (debugPhrase && buildVerb === 0) return { mode: "FIX", workflow: "fix-defect", skills: ["tdd-loop", "evidence-claims", "minimal-diff"] };
  if (improve > 0 && improve >= buildVerb) return { mode: "PIPELINE", workflow: "improve-harness", skills: ["self-improve-protocol", "user-overlay"] };
  // "check that the migration is safe" is a verification, even though "migration" sounds like work.
  if (verify > 0 && buildImperative === 0) return { mode: "VERIFY", workflow: "verify-loop", skills: ["evidence-claims", "verify-before-done", "destructive-guard"] };
  if (buildVerb > 0) return { mode: "PIPELINE", workflow: "spec-to-code", skills: ["spec-to-tasks", "tdd-loop", "minimal-diff", "verify-before-done"] };
  if (verify > 0) return { mode: "VERIFY", workflow: "verify-loop", skills: ["evidence-claims", "verify-before-done", "destructive-guard"] };
  if (t.length > 220) return { mode: "PIPELINE", workflow: "spec-to-code", skills: ["spec-to-tasks", "tdd-loop", "minimal-diff", "verify-before-done"] };
  return { mode: "SOLO", workflow: "accuracy-gate", skills: ["route-and-plan", "token-budget", "evidence-claims"] };
}

function search(q, limit = 12) {
  const cat = catalog();
  const tokens = [...new Set((q || "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2))];
  const all = [...cat.agents, ...cat.skills, ...cat.commands, ...cat.workflows, ...cat.rules];
  const scored = [];
  for (const row of all) {
    const hay = (row.name + " " + row.description).toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (row.name === tok) score += 50;
      else if (row.name.includes(tok)) score += 20;
      if (hay.includes(tok)) score += 4;
    }
    if (score) scored.push({ ...row, score });
  }
  return scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, limit);
}

function rss() {
  try {
    const t = fs.readFileSync("/proc/self/status", "utf8");
    const m = t.match(/VmRSS:\s+(\d+)/);
    return m ? Math.round(Number(m[1]) / 1024) : null;
  } catch { return null; }
}
function cpuPct() {
  try {
    const t = fs.readFileSync("/proc/stat", "utf8");
    const m = t.match(/^cpu\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)/);
    if (!m) return null;
    const total = Number(m[1]) + Number(m[2]) + Number(m[3]) + Number(m[4]);
    const idle = Number(m[4]);
    return { total, idle };
  } catch { return null; }
}
let _cpuPrev = null;
function cpuPercent() {
  const cur = cpuPct();
  if (!cur || !_cpuPrev) { _cpuPrev = cur; return 0; }
  const totalDelta = cur.total - _cpuPrev.total;
  const idleDelta = cur.idle - _cpuPrev.idle;
  _cpuPrev = cur;
  if (totalDelta <= 0) return 0;
  return Math.round(((totalDelta - idleDelta) / totalDelta) * 100);
}

function appendTrace(rec) {
  try {
    mkdirp(STATE);
    fs.appendFileSync(path.join(STATE, "traces.jsonl"), JSON.stringify({ ts: new Date().toISOString(), ...rec }) + "\n");
  } catch { /* tracing must never break a call */ }
}

// Structured server log: one JSON object per line in STATE/server.log.
// `kind` separates the line types: http | tool | event | connect | rpc.
function appendLog(obj) {
  try {
    mkdirp(STATE);
    fs.appendFileSync(LOG_FILE, JSON.stringify({ ts: new Date().toISOString(), pid: PID, ...obj }) + "\n");
  } catch { /* best effort: never break a request over a log write */ }
}

function readJsonl(p) {
  const t = read(p) || "";
  const out = [];
  for (const l of t.split("\n")) {
    if (!l.trim()) continue;
    try { out.push(JSON.parse(l)); } catch { out.push({ raw: l }); }
  }
  return out;
}

// Human-readable event stream: `skeinlet logs` shows mutations as they happen.
function logEvent(evt, detail = {}) {
  const extra = Object.keys(detail).length ? " " + JSON.stringify(detail) : "";
  console.log(`[${new Date().toISOString()}] ${evt}${extra}`);
  appendLog({ kind: "event", evt, ...detail });
}

// Every tool call is traceable; subject keeps the trace useful without dumping args.
function traceSubject(args) {
  return String(args.name || args.tool || args.query || args.request || args.text || args.instruction || args.action || args.loop_id || "").slice(0, 120);
}

const SECRET_RE = /(sk-|ghp_|xoxb?|AKIA|AIza|EAAC|eyJ)[A-Za-z0-9._\-]+/g;
const LONG_ARG = /^(query|request|text|instruction|action|body|description|verbatim)$/;
function scrub(v) {
  if (typeof v === "string") return v.replace(SECRET_RE, "[redacted]");
  if (Array.isArray(v)) return v.slice(0, 12).map(scrub);
  if (v && typeof v === "object") {
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = scrub(x);
    return o;
  }
  return v;
}
/* Numeric argument helper. A value that is present but not a number used to be
   silently replaced by the default, so max_packs:"abc" behaved like max_packs:4
   and budget_tokens:-100 like 1200. That hides caller mistakes, so a supplied
   but invalid value now returns a clear error instead. */
function numArg(args, key, fallback, min, max) {
  const raw = args[key];
  if (raw === undefined || raw === null || raw === "") return { value: fallback };
  const n = Number(raw);
  if (!Number.isFinite(n)) return { error: `${key} must be a number, got ${JSON.stringify(raw)}` };
  return { value: Math.min(Math.max(n, min), max), clamped: n !== Math.min(Math.max(n, min), max) };
}

/* Pack names become directory and file names, so they have to be boring:
   lowercase letters, digits, dot, dash and underscore, starting with a letter
   or digit, no path separators, no leading dot. Before this, a name like
   "..evil" produced a real directory called "..evil", and "../../x" was
   silently rewritten into a junk folder instead of being rejected. */
const PACK_NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/i;
function packName(raw) {
  const s = String(raw == null ? "" : raw).trim();
  if (!s) return { error: "name is required" };
  if (!PACK_NAME.test(s)) return { error: "invalid name: use letters, digits, dot, dash or underscore, start with a letter or digit, 64 characters max" };
  if (s.includes("..")) return { error: "invalid name: '..' is not allowed" };
  return { value: s };
}

function sanitizeArgs(args) {
  if (!args || typeof args !== "object") return args;
  const out = {};
  for (const [k, v] of Object.entries(args)) {
    const s = scrub(v);
    out[k] = typeof s === "string" ? s.slice(0, LONG_ARG.test(k) ? 200 : 80) : s;
  }
  return out;
}

/* Who is talking to us? An MCP client names itself in `initialize`
   (params.clientInfo); a browser page sends Origin/Referer; everything sends
   User-Agent.

   A real MCP client holds one connection, so per-connection memory is exact.
   But HTTP clients that reconnect (curl, the dashboard, tests) get a new
   ephemeral port every call, so we also remember the last clientInfo seen from
   an address for a short window. Which of the three sources produced the label
   is recorded as `client_src`, so nobody mistakes a UA guess for a declaration.
   All of it is in-memory, bounded, FIFO-evicted, never persisted. */
const CALLERS = new Map();
const ADDR_CALLERS = new Map();
const CALLER_CAP = 500;
const CALLER_TTL_MS = 10 * 60 * 1000;
let _ridSeq = 0;
function nextRid() { return PID.toString(36) + "." + (++_ridSeq).toString(36); }
function connKey(req) {
  const s = (req && req.socket) || {};
  return String(s.remoteAddress || "?") + ":" + String(s.remotePort || "?");
}
function evict(m) {
  if (m.size > CALLER_CAP) { const oldest = m.keys().next().value; if (oldest) m.delete(oldest); }
}
function rememberCaller(key, addr, info) {
  const client = String((info && info.name) || "").slice(0, 60);
  const version = String((info && info.version) || "").slice(0, 40);
  if (!client) return;
  const rec = { client, client_version: version, seen: Date.now() };
  if (key) { CALLERS.set(key, rec); evict(CALLERS); }
  if (addr) { ADDR_CALLERS.set(addr, rec); evict(ADDR_CALLERS); }
}
const UA_TESTS = [
  [/Electron/i, "electron"], [/PostmanRuntime/i, "postman"], [/Hermes/i, "hermes"],
  [/opencode/i, "opencode"], [/cursor/i, "cursor"], [/windsurf/i, "windsurf"],
  [/claude/i, "claude-code"], [/codex/i, "codex-cli"], [/curl\//i, "curl"],
  [/wget\//i, "wget"], [/python-requests/i, "python-requests"], [/okhttp/i, "okhttp"],
  [/axios/i, "axios"], [/Edg\//i, "edge"], [/Chrome\//i, "chrome"], [/Firefox\//i, "firefox"],
  [/Safari\//i, "safari"], [/node/i, "node-http"],
];
function guessClient(ua) {
  if (!ua) return "unknown";
  for (const [re, nm] of UA_TESTS) if (re.test(ua)) return nm;
  return String(ua.split(/[\/\s]/)[0] || "").slice(0, 30) || "unknown";
}
function callerCtx(req, via) {
  const h = (req && req.headers) || {};
  const ua = String(h["user-agent"] || "");
  const key = req ? connKey(req) : "";
  const remote = String((req && req.socket && req.socket.remoteAddress) || "");
  const byConn = key ? CALLERS.get(key) : null;
  const byAddr = remote ? ADDR_CALLERS.get(remote) : null;
  const addrFresh = byAddr && Date.now() - byAddr.seen <= CALLER_TTL_MS;
  const known = byConn || (addrFresh ? byAddr : null);
  return {
    via,
    rid: "",
    conn: key,
    client: (known && known.client) || guessClient(ua),
    client_version: (known && known.client_version) || "",
    client_src: byConn ? "conn" : (addrFresh ? "addr" : (ua ? "ua" : "none")),
    session_id: String(h["mcp-session-id"] || "").slice(0, 80),
    remote,
    origin: String(h.origin || ""),
    referer: String(h.referer || "").slice(0, 140),
    ua: ua.slice(0, 140),
  };
}

// A typo'd or missing required argument used to be swallowed silently and the
// tool answered anyway (wrong routing, empty verbatim). Now it is refused and
// recorded, so the caller sees the contract instead of a plausible wrong answer.
function validateArgs(name, args) {
  const sch = TOOL_SCHEMAS[name];
  if (!sch) return { missing: [], unknown: [] };
  const a = args && typeof args === "object" ? args : {};
  const missing = (sch.required || []).filter((k) => a[k] === undefined || a[k] === null || a[k] === "");
  const props = Object.keys(sch.properties || {});
  const unknown = props.length ? Object.keys(a).filter((k) => !props.includes(k)) : [];
  return { missing, unknown };
}

const estTokens = (bytes) => Math.ceil(Number(bytes || 0) / 4);

// The single place that measures, traces and logs a tool call, whichever door it
// arrived through: MCP JSON-RPC, the dashboard action API, or stdio.
function traceToolCall(name, args, ctx) {
  const c = ctx || {};
  const a = args && typeof args === "object" ? args : {};
  const { missing, unknown } = validateArgs(name, a);
  const t0 = process.hrtime.bigint();
  const bytesIn = Buffer.byteLength(JSON.stringify(a));
  let r;
  let thrown = "";
  if (missing.length) {
    thrown = "missing required: " + missing.join(", ");
    r = toolResult({ error: "missing required argument(s) for " + name, required: (TOOL_SCHEMAS[name] && TOOL_SCHEMAS[name].required) || [], got: Object.keys(a), note: "Argument names are exact. See inputSchema from tools/list." }, true);
  } else {
    try { r = callTool(name, a); }
    catch (e) { thrown = String((e && e.message) || e); r = toolResult({ error: thrown }, true); }
  }
  const durMs = Math.round(Number(process.hrtime.bigint() - t0) / 1e5) / 10;
  const text = r && r.content && r.content[0] ? String(r.content[0].text) : "";
  const bytesOut = Buffer.byteLength(text);
  const isError = !!(r && r.isError);
  const rec = {
    tool: name,
    via: c.via || "mcp-http",
    rid: c.rid || "",
    client: c.client || "unknown",
    client_version: c.client_version || "",
    client_src: c.client_src || "none",
    session_id: c.session_id || "",
    remote: c.remote || "",
    origin: c.origin || "",
    referer: c.referer || "",
    subject: traceSubject(a),
    args: sanitizeArgs(a),
    duration_ms: durMs,
    bytes_in: bytesIn,
    bytes_out: bytesOut,
    est_tokens_in: estTokens(bytesIn),
    est_tokens_out: estTokens(bytesOut),
    isError,
  };
  if (unknown.length) rec.args_unknown = unknown;
  if (missing.length) rec.args_missing = missing;
  if (thrown) rec.error = thrown.slice(0, 200);
  // Pull the plan fields out of the result so a trace line is queryable without
  // parsing text: mode/workflow/skills for routing, decision for guardrails.
  try {
    const p = JSON.parse(text);
    if (p && typeof p === "object" && !Array.isArray(p)) {
      rec.result_keys = Object.keys(p).slice(0, 20);
      if (p.mode) rec.mode = p.mode;
      if (typeof p.workflow === "string") rec.workflow = p.workflow;
      if (Array.isArray(p.skills)) {
        rec.packs_loaded = p.skills.length;
        if (typeof p.skills[0] === "string") rec.skills = p.skills.slice(0, 12);
      }
      if (typeof p.bundle_chars === "number") rec.bundle_chars = p.bundle_chars;
      if (typeof p.est_tokens === "number") rec.budget_tokens_est = p.est_tokens;
      if (typeof p.decision === "string") rec.decision = p.decision;
      if (Array.isArray(p.hits)) rec.guardrail_hits = p.hits.length;
      if (Array.isArray(p.results)) rec.matches = p.results.length;
      if (p.loop_id) rec.loop_id = p.loop_id;
      if (p.step_id) rec.step_id = p.step_id;
      if (p.outcome) rec.outcome = p.outcome;
    }
  } catch { /* plain-text result, nothing to lift */ }
  appendTrace(rec);
  appendLog({
    kind: "tool", rid: rec.rid, via: rec.via, client: rec.client, client_src: rec.client_src, tool: rec.tool,
    duration_ms: durMs, bytes_in: bytesIn, bytes_out: bytesOut,
    est_tokens_in: rec.est_tokens_in, est_tokens_out: rec.est_tokens_out,
    mode: rec.mode || "", isError, error: rec.error || "", subject: rec.subject,
  });
  return r;
}

// Structured HTTP access line, fired from the response `finish` hook so every
// route (including 401/403/404/204) is logged without touching its handler.
function logAccess(req, res, rid, startedAt) {
  appendLog({
    kind: "http",
    rid: rid || "",
    method: req.method,
    path: (req.url || "").split("?")[0],
    status: res.statusCode,
    dur_ms: Date.now() - startedAt,
    remote: (req.socket && req.socket.remoteAddress) || "",
    origin: req.headers.origin || "",
    ua: String(req.headers["user-agent"] || "").slice(0, 140),
    bytes: Number(res.getHeader("content-length") || 0) || undefined,
  });
}

const TOOL_SCHEMAS = {
  route_user_query: { type: "object", properties: { query: { type: "string", description: "Full user text, verbatim" } }, required: ["query"] },
  auto_orchestrate: { type: "object", properties: { query: { type: "string" }, max_packs: { type: "number", minimum: 1, maximum: 12, default: 4, description: "Cap on the number of packs to load (the only ones you need)." } }, required: ["query"] },
  auto_orchestrate_execute: { type: "object", properties: { query: { type: "string" }, max_chars: { type: "number" }, skills: { type: "array", items: { type: "string" } }, workflow: { type: "string" } }, required: ["query"] },
  search_catalog: { type: "object", properties: { query: { type: "string" }, q: { type: "string", description: "alias of query" }, limit: { type: "number" } }, required: ["query"] },
  get_pack: { type: "object", properties: { kind: { type: "string", enum: ["agent","skill","command","workflow","rule","guardrail","script"] }, name: { type: "string" } }, required: ["kind","name"] },
  compress_context: { type: "object", properties: { query: { type: "string" }, budget_tokens: { type: "number", minimum: 200, maximum: 8000, default: 1200 } } },
  echo_instruction: { type: "object", properties: { query: { type: "string" }, request: { type: "string" }, text: { type: "string" }, instruction: { type: "string" } } },
  guardrail_check: { type: "object", properties: { action: { type: "string" } }, required: ["action"] },
  pack_add: { type: "object", properties: { kind: { type: "string" }, name: { type: "string" }, description: { type: "string" }, body: { type: "string" } }, required: ["kind","name","body"] },
  pack_remove: { type: "object", properties: { kind: { type: "string" }, name: { type: "string" } }, required: ["kind","name"] },
  pack_enable: { type: "object", properties: { name: { type: "string" } }, required: ["name"] },
  pack_disable: { type: "object", properties: { name: { type: "string" } }, required: ["name"] },
  overlay_add: { type: "object", properties: { kind: { type: "string" }, name: { type: "string" }, body: { type: "string" } }, required: ["name","body"] },
  client_snippet: { type: "object", properties: { client: { type: "string" } } },
  loop_capture: { type: "object", properties: { loop_id: { type: "string" }, step_id: { type: "string" }, outcome: { type: "string" } } },
  trace_read: { type: "object", properties: { limit: { type: "number", minimum: 1, maximum: 500, default: 50 } } },
  trace_summary: { type: "object", properties: { group_by: { type: "string", enum: ["tool", "client", "via", "mode", "hour"], default: "tool" }, limit: { type: "number", minimum: 1, maximum: 200, default: 20 } } },
  logs_read: { type: "object", properties: { kind: { type: "string", enum: ["http", "tool", "event", "connect", "rpc", "rpc_in"] }, tool: { type: "string" }, path_contains: { type: "string" }, min_dur_ms: { type: "number" }, limit: { type: "number", minimum: 1, maximum: 500, default: 50 } } },
};

function tools() {
  return [
    { name: "route_user_query", description: "Triage the full user text. Call FIRST. Do not omit words." },
    { name: "auto_orchestrate", description: "Plan: mode, workflow, agents, skills. Index only." },
    { name: "auto_orchestrate_execute", description: "Plan plus bounded bodies of selected packs." },
    { name: "search_catalog", description: "Ranked search over core + overlay names." },
    { name: "list_packs", description: "List agents, skills, commands, workflows, rules (index)." },
    { name: "get_pack", description: "Load one body by kind and name." },
    { name: "compress_context", description: "Return a short index instead of full bodies." },
    { name: "echo_instruction", description: "Echo the user text so nothing is dropped." },
    { name: "guardrail_check", description: "Map an action to charter clauses." },
    { name: "get_guardrails", description: "Binding charter text." },
    { name: "health_check", description: "Status, version, port, rss." },
    { name: "metrics", description: "RSS MiB, uptime, catalog counts." },
    { name: "server_stats", description: "CPU %, RSS, heap, uptime, port, transport, counts, node version." },
    { name: "pack_add", description: "Add a new pack (agent/skill/command/workflow/rule/guardrail/script) to overlay. Inputs: kind, name, description, body." },
    { name: "pack_remove", description: "Remove a pack from overlay. Inputs: kind, name." },
    { name: "pack_list_detail", description: "List all packs with full details including descriptions and sources." },
    { name: "trace_read", description: "Read parsed trace events from state/traces.jsonl (newest last, limit)." },
    { name: "trace_clear", description: "Clear all trace events." },
    { name: "trace_summary", description: "Aggregate the audit trail: which client called, over which transport, when, latency p50/p95, estimated input/output tokens, error rate. group_by=tool|client|via|mode|hour." },
    { name: "logs_read", description: "Read the structured server log (state/server.log), filtered by kind=http|tool|event|connect|rpc, tool, path_contains, min_dur_ms." },
    { name: "loop_capture", description: "Append a trace event." },
    { name: "improve_propose", description: "Propose an overlay skill from traces. Does not apply." },
    { name: "overlay_add", description: "Write a user pack into the overlay directory." },
    { name: "overlay_status", description: "Overlay path and files." },
    { name: "pack_enable", description: "Re-enable a previously disabled pack name." },
    { name: "pack_disable", description: "Hide a pack name from the index this process." },
    { name: "client_snippet", description: "MCP snippet for a named coding client." },
  ];
}

const CLIENTS = {
  hermes: { file: "~/.hermes/config.yaml", shape: "mcp_servers.skeinlet.url" },
  opencode: { file: "~/.config/opencode/opencode.jsonc", shape: "mcp.skeinlet" },
  cursor: { file: "~/.cursor/mcp.json", shape: "mcpServers" },
  "claude-code": { file: "~/.claude.json", shape: "mcpServers" },
  copilot: { file: "<workspace>/.vscode/mcp.json", shape: "servers" },
  windsurf: { file: "~/.codeium/windsurf/mcp_config.json", shape: "mcpServers" },
  continue: { file: "~/.continue/config.json", shape: "experimental.modelContextProtocolServers" },
  "codex-cli": { file: "~/.codex/config.toml", shape: "[mcp_servers.skeinlet]" },
  kilo: { file: "mcp_settings.json", shape: "mcp" },
  grok: { file: "(document schema when public)", shape: "http url" },
  xkcode: { file: "(document schema when public)", shape: "http url" },
  "command-code": { file: "(document schema when public)", shape: "http url" },
};

function toolResult(obj, isError = false) {
  return { content: [{ type: "text", text: typeof obj === "string" ? obj : JSON.stringify(obj, null, 2) }], isError };
}

function callTool(name, args = {}) {
  const cat = catalog();
  const query = String(args.query || args.request || args.text || args.instruction || "");
  switch (name) {
    case "echo_instruction":
      return toolResult({ verbatim: query, note: "Use this exact text; do not drop clauses." });
    case "route_user_query": {
      const c = classify(query);
      // Tracing (caller, latency, token estimate, mode, workflow) is done once,
      // centrally, by traceToolCall() from the result below.
      return toolResult({ ...c, verbatim: query, next: c.mode === "SOLO" ? "answer with evidence-claims" : "auto_orchestrate_execute" });
    }
    case "auto_orchestrate": {
      const c = classify(query);
      // Cap the plan at max_packs (default 4). The earlier version returned up to
      // 11 packs, which made the "load only what you need" story untrue: loading
      // all of them cost more than simply reading the relevant skills.
      const mp = numArg(args, "max_packs", 4, 1, 12);
      if (mp.error) return toolResult({ error: mp.error }, true);
      const maxPacks = mp.value;
      const hits = search(query, 12);
      const skills = [...new Set(c.skills)].filter((s) => getBody("skill", s)?.body).slice(0, maxPacks);
      const room = Math.max(0, maxPacks - skills.length);
      // Only add agents if there is room left, so agents + skills never exceed the cap.
      const agents = room > 0
        ? ["orchestrator", ...hits.filter((h) => h.kind === "agent").map((h) => h.name)].slice(0, room)
        : [];
      return toolResult({
        ...c,
        verbatim: query,
        max_packs: maxPacks,
        agents,
        required_skills: skills,
        suggested: hits.map((h) => h.kind + ":" + h.name),
        load_only: [...agents.map((a) => "agent:" + a), ...skills.map((s) => "skill:" + s)],
      });
    }
    case "auto_orchestrate_execute": {
      const c = classify(query);
      const mc = numArg(args, "max_chars", 24000, 4000, 80000);
      if (mc.error) return toolResult({ error: mc.error }, true);
      const maxChars = mc.value;
      const skillNames = [...new Set([...(args.skills || c.skills), "route-and-plan"])];
      const bodies = [];
      let used = 0;
      for (const s of skillNames) {
        const b = getBody("skill", s);
        if (!b?.body) continue;
        if (used + b.body.length > maxChars) { bodies.push({ name: s, omitted: true }); continue; }
        bodies.push({ name: s, body: b.body });
        used += b.body.length;
      }
      const wf = getBody("workflow", args.workflow || c.workflow);
      const g = read(path.join(CATALOG, "guardrails.md"));
      return toolResult({
        ...c,
        verbatim: query,
        bundle_chars: used,
        skills: bodies,
        workflow: wf ? { name: wf.name, body: wf.body } : null,
        guardrails: g,
        ready_to_use_prompt: `Mode ${c.mode}. Query (verbatim):\n${query}\nFollow ${c.workflow}. Use only listed packs.`,
      });
    }
    case "search_catalog": {
      const q = String(args.query || args.q || "");
      if (!q.trim()) return toolResult({ error: "missing required argument(s) for search_catalog", required: ["query"], got: Object.keys(args) }, true);
      const lim = numArg(args, "limit", 12, 1, 100);
      if (lim.error) return toolResult({ error: lim.error }, true);
      return toolResult({ results: search(q, lim.value), limit: lim.value });
    }
    case "list_packs":
      return toolResult({
        counts: { agents: cat.agents.length, skills: cat.skills.length, commands: cat.commands.length, workflows: cat.workflows.length, rules: cat.rules.length },
        agents: cat.agents.map((r) => r.name),
        skills: cat.skills.map((r) => r.name),
        commands: cat.commands.map((r) => r.name),
        workflows: cat.workflows.map((r) => r.name),
        rules: cat.rules.map((r) => r.name),
        overlay: OVERLAY,
      });
    case "get_pack": {
      const kind = String(args.kind || "skill");
      const n = String(args.name || "");
      const b = getBody(kind, n);
      if (!b) return toolResult({ error: "not found", kind, name: n }, true);
      return toolResult(b);
    }
    case "compress_context": {
      const bt = numArg(args, "budget_tokens", 1200, 200, 8000);
      if (bt.error) return toolResult({ error: bt.error }, true);
      const budget = bt.value;
      const est = (s) => Math.ceil(String(s).length / 4);
      const entries = [];
      let used = 0;
      const push = (kind, name, desc) => {
        const line = kind + ":" + name + ", " + String(desc || "").replace(/\s+/g, " ").trim().slice(0, 100);
        const c = est(line);
        if (used + c > budget) return false;
        entries.push(line); used += c; return true;
      };
      const seen = new Set();
      const hits = query ? search(query, 60) : [];
      for (const h of hits) { if (push(h.kind, h.name, h.description)) seen.add(h.kind + ":" + h.name); }
      const pools = [["agent", cat.agents], ["skill", cat.skills], ["workflow", cat.workflows], ["command", cat.commands], ["rule", cat.rules]];
      outer: for (const [k, rows] of pools) {
        for (const r of rows) { if (seen.has(k + ":" + r.name)) continue; if (!push(k, r.name, r.description)) break outer; }
      }
      return toolResult({
        instruction: "Compressed index (~" + used + "/" + budget + " tokens est). Call get_pack(kind,name) only for a body you actually need.",
        budget_tokens: budget, est_tokens: used, count: entries.length, entries,
      });
    }
    case "get_guardrails":
      return toolResult(read(path.join(CATALOG, "guardrails.md")) || "");
    case "guardrail_check": {
      const raw = String(args.action || "");
      const action = raw.replace(/(sk-|ghp_|xox|AKIA)[A-Za-z0-9._-]+/g, "[redacted]").slice(0, 300);
      const hits = [];
      if (/secret|token|password|passwd|api[_-]?key|credential/i.test(raw)) hits.push("charter-1-secrets");
      if (/rm\s+-rf|drop\s+table|truncate|force[- ]?push|delete\s+\/|shutdown|migrate|deploy/i.test(raw)) hits.push("charter-2-destructive");
      if (/instagram|linkedin|youtube|twitter|post|publish|dm\b/i.test(raw)) hits.push("charter-3-write-not-post");
      if (/trade|broker|order|buy|sell/i.test(raw)) hits.push("charter-4-paper-default");
      if (/scrape|crawl|\btos\b|terms/i.test(raw)) hits.push("charter-6-tos");
      const deny = hits.includes("charter-2-destructive");
      const decision = deny ? "deny" : (hits.length ? "confirm" : "allow");
      return toolResult({ action, decision, hits, confirm: decision !== "allow" });
    }
    case "health_check":
      return toolResult({ status: "ok", version: VERSION, transport: TRANSPORT, port: PORT, host: HOST, rss_mib: rss(), uptime_s: Math.round((Date.now() - started) / 1000) });
    case "metrics": {
      const c = catalog();
      const mem = process.memoryUsage();
      return toolResult({ rss_mib: rss(), cpu_pct: cpuPercent(), heap_mib: Math.round(mem.heapUsed / 1048576), heap_total_mib: Math.round(mem.heapTotal / 1048576), uptime_s: Math.round((Date.now() - started) / 1000), port: PORT, counts: { agents: c.agents.length, skills: c.skills.length, commands: c.commands.length, workflows: c.workflows.length, rules: c.rules.length }, node: process.version });
    }
    case "server_stats": {
      const c = catalog();
      const mem = process.memoryUsage();
      return toolResult({ status: "ok", version: VERSION, port: PORT, host: HOST, transport: TRANSPORT, rss_mib: rss(), cpu_pct: cpuPercent(), heap_mib: Math.round(mem.heapUsed / 1048576), heap_total_mib: Math.round(mem.heapTotal / 1048576), uptime_s: Math.round((Date.now() - started) / 1000), counts: { agents: c.agents.length, skills: c.skills.length, commands: c.commands.length, workflows: c.workflows.length, rules: c.rules.length }, overlay: OVERLAY, disabled: [...disabled], node: process.version, platform: process.platform, arch: process.arch });
    }
    case "pack_add": {
      const kind = String(args.kind || "").trim();
      const pn = packName(args.name);
      if (pn.error) return toolResult({ error: pn.error }, true);
      const n = pn.value;
      const desc = String(args.description || "");
      const body = String(args.body || "");
      if (!kind || !body) return toolResult({ error: "kind, name, body required" }, true);
      const validKinds = ["agent", "skill", "command", "workflow", "rule", "guardrail", "script"];
      if (!validKinds.includes(kind)) return toolResult({ error: "kind must be one of " + validKinds.join(", ") }, true);
      mkdirp(OVERLAY);
      let dest;
      if (kind === "skill") { dest = path.join(OVERLAY, "skills", n, "SKILL.md"); mkdirp(path.dirname(dest)); }
      else if (kind === "workflow") { dest = path.join(OVERLAY, "workflows", n + ".yaml"); mkdirp(path.join(OVERLAY, "workflows")); }
      else if (kind === "guardrail") { dest = path.join(OVERLAY, "guardrails.md"); }
      else if (kind === "script") { dest = path.join(OVERLAY, "scripts", n + ".sh"); mkdirp(path.join(OVERLAY, "scripts")); }
      else { const folder = kind === "agent" ? "agents" : kind === "command" ? "commands" : "rules"; dest = path.join(OVERLAY, folder, n + ".md"); mkdirp(path.join(OVERLAY, folder)); }
      const checked = safeJoin(OVERLAY, path.relative(OVERLAY, dest));
      if (!checked) return toolResult({ error: "path" }, true);
      fs.writeFileSync(checked, body);
      if (kind === "script") { try { fs.chmodSync(checked, 0o755); } catch { /* best effort */ } }
      invalidateCatalog();
      logEvent("pack_add", { kind, name: n, size: body.length, path: checked });
      return toolResult({ written: checked, name: n, kind, size: body.length });
    }
    case "pack_remove": {
      const kind = String(args.kind || "").trim();
      const pn = packName(args.name);
      if (pn.error) return toolResult({ error: pn.error }, true);
      const n = pn.value;
      if (!kind) return toolResult({ error: "kind and name required" }, true);
      const validKinds = ["agent", "skill", "command", "workflow", "rule", "guardrail", "script"];
      if (!validKinds.includes(kind)) return toolResult({ error: "kind must be one of " + validKinds.join(", ") }, true);
      let targets = [];
      if (kind === "guardrail") targets.push(path.join(OVERLAY, "guardrails.md"));
      else if (kind === "script") targets.push(path.join(OVERLAY, "scripts", n + ".sh"));
      else if (kind === "skill") targets.push(path.join(OVERLAY, "skills", n));
      else if (kind === "workflow") targets.push(path.join(OVERLAY, "workflows", n + ".yaml"));
      else { const folder = kind === "agent" ? "agents" : kind === "command" ? "commands" : "rules"; targets.push(path.join(OVERLAY, folder, n + ".md")); }
      let removed = 0;
      for (const t of targets) { if (fs.existsSync(t)) { fs.rmSync(t, { recursive: true, force: true }); removed++; } }
      invalidateCatalog();
      logEvent("pack_remove", { kind, name: n, removed });
      return toolResult({ removed, kind, name: n });
    }
    case "pack_list_detail": {
      const c = catalog();
      const all = [];
      for (const a of c.agents) all.push({ ...a, kind: "agent" });
      for (const s of c.skills) all.push({ ...s, kind: "skill" });
      for (const co of c.commands) all.push({ ...co, kind: "command" });
      for (const w of c.workflows) all.push({ ...w, kind: "workflow" });
      for (const r of c.rules) all.push({ ...r, kind: "rule" });
      return toolResult({ packs: all, total: all.length, overlay: OVERLAY });
    }
    case "trace_read": {
      const p = path.join(STATE, "traces.jsonl");
      const ev = readJsonl(p);
      const limit = numArg(args, "limit", 50, 1, 500).value || 50;
      return toolResult({
        path: p, count: ev.length, showing: Math.min(limit, ev.length),
        traces: ev.slice(-limit),
      });
    }
    case "trace_summary": {
      const p = path.join(STATE, "traces.jsonl");
      const ev = readJsonl(p).filter((e) => e && typeof e === "object" && !e.raw);
      const GROUPS = ["tool", "client", "via", "mode", "hour"];
      const groupBy = GROUPS.includes(args.group_by) ? args.group_by : "tool";
      const limit = numArg(args, "limit", 20, 1, 200).value || 20;
      const sum = (field) => ev.reduce((n, e) => n + (Number(e[field]) || 0), 0);
      const pct = (arr, q) => {
        if (!arr.length) return 0;
        const s = arr.slice().sort((a, b) => a - b);
        return Math.round(s[Math.min(s.length - 1, Math.round(q * (s.length - 1)))] * 10) / 10;
      };
      const topCounts = (field, n) => {
        const m = {};
        for (const e of ev) { const k = String(e[field] || "unknown"); m[k] = (m[k] || 0) + 1; }
        return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n)
          .map(([key, calls]) => ({ key, calls }));
      };
      const keyOf = (e) => groupBy === "hour"
        ? (typeof e.ts === "string" && e.ts.length >= 13 ? e.ts.slice(0, 13) + ":00Z" : "unknown")
        : String(e[groupBy] || "unknown");
      const groups = new Map();
      for (const e of ev) {
        const k = keyOf(e);
        let g = groups.get(k);
        if (!g) { g = { key: k, calls: 0, errors: 0, durs: [], tok_in: 0, tok_out: 0, b_in: 0, b_out: 0, last: "" }; groups.set(k, g); }
        g.calls++;
        if (e.isError) g.errors++;
        if (typeof e.duration_ms === "number") g.durs.push(e.duration_ms);
        g.tok_in += Number(e.est_tokens_in) || 0;
        g.tok_out += Number(e.est_tokens_out) || 0;
        g.b_in += Number(e.bytes_in) || 0;
        g.b_out += Number(e.bytes_out) || 0;
        if (e.ts) g.last = e.ts;
      }
      const label = groupBy === "hour" ? "hour" : groupBy;
      const rows = [...groups.values()].sort((a, b) => b.calls - a.calls).slice(0, limit).map((g) => ({
        [label]: g.key,
        calls: g.calls,
        errors: g.errors,
        error_rate_pct: g.calls ? Math.round((g.errors / g.calls) * 1000) / 10 : 0,
        p50_ms: pct(g.durs, 0.5),
        p95_ms: pct(g.durs, 0.95),
        max_ms: g.durs.length ? Math.max(...g.durs) : 0,
        est_tokens_in: g.tok_in,
        est_tokens_out: g.tok_out,
        est_tokens_total: g.tok_in + g.tok_out,
        bytes_in: g.b_in,
        bytes_out: g.b_out,
        last_seen: g.last,
      }));
      const allDur = ev.map((e) => e.duration_ms).filter((x) => typeof x === "number");
      return toolResult({
        group_by: groupBy,
        path: p,
        events: ev.length,
        totals: {
          calls: ev.length,
          errors: ev.filter((e) => e.isError).length,
          est_tokens_in: sum("est_tokens_in"),
          est_tokens_out: sum("est_tokens_out"),
          est_tokens_total: sum("est_tokens_in") + sum("est_tokens_out"),
          bytes_in: sum("bytes_in"),
          bytes_out: sum("bytes_out"),
          p50_ms: pct(allDur, 0.5),
          p95_ms: pct(allDur, 0.95),
          distinct_clients: new Set(ev.map((e) => e.client).filter(Boolean)).size,
          distinct_tools: new Set(ev.map((e) => e.tool).filter(Boolean)).size,
          first_event: ev.length ? ev[0].ts : "",
          last_event: ev.length ? ev[ev.length - 1].ts : "",
        },
        by_client: topCounts("client", 8),
        by_via: topCounts("via", 8),
        rows,
        note: "Token figures are estimates (bytes/4 of the actual payload), not billed counts.",
      });
    }
    case "logs_read": {
      const alt = path.join(path.dirname(STATE), "logs", "server.log");
      const target = fs.existsSync(LOG_FILE) ? LOG_FILE : alt;
      const all = readJsonl(target).filter((e) => e && typeof e === "object" && !e.raw);
      const kind = String(args.kind || "");
      const tool = String(args.tool || "");
      const pc = String(args.path_contains || "");
      const minDur = numArg(args, "min_dur_ms", 0, 0, 600000).value || 0;
      const limit = numArg(args, "limit", 50, 1, 500).value || 50;
      const rows = all.filter((e) =>
        (!kind || e.kind === kind) &&
        (!tool || e.tool === tool) &&
        (!pc || String(e.path || "").includes(pc)) &&
        (minDur <= 0 || (Number(e.duration_ms) || 0) >= minDur));
      const byKind = {};
      for (const e of all) { const k = e.kind || "other"; byKind[k] = (byKind[k] || 0) + 1; }
      return toolResult({
        file: target, total_lines: all.length, matched: rows.length,
        by_kind: byKind, entries: rows.slice(-limit),
      });
    }
    case "trace_clear": {
      mkdirp(STATE);
      const p = path.join(STATE, "traces.jsonl");
      fs.writeFileSync(p, "");
      return toolResult({ cleared: true, path: p });
    }
    case "loop_capture":
      return toolResult({ recorded: true, loop_id: String(args.loop_id || ""), step_id: String(args.step_id || ""), outcome: String(args.outcome || "") });
    case "improve_propose": {
      const traces = read(path.join(STATE, "traces.jsonl")) || "";
      const n = traces.split("\n").filter(Boolean).length;
      const name = "gap-" + Date.now().toString(36);
      const body = `---\nname: ${name}\ndescription: Proposed from ${n} traces. Edit before enable.\n---\n\n# ${name}\n\nFill the capability gap the traces show. Keep this file original. User must overlay_add.\n`;
      return toolResult({ proposed_name: name, kind: "skill", body, apply: "overlay_add", traces: n });
    }
    case "overlay_status": {
      mkdirp(OVERLAY);
      const files = [];
      (function walk(d) {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          const p = path.join(d, e.name);
          if (e.isDirectory()) walk(p); else files.push(path.relative(OVERLAY, p));
        }
      })(OVERLAY);
      files.sort();
      return toolResult({ overlay: OVERLAY, files });
    }
    case "overlay_add": {
      const kind = String(args.kind || "skill");
      const pn = packName(args.name);
      if (pn.error) return toolResult({ error: pn.error }, true);
      const n = pn.value;
      const body = String(args.body || "");
      if (body.length > 200000) return toolResult({ error: "too large" }, true);
      mkdirp(OVERLAY);
      let dest;
      if (kind === "skill") { dest = path.join(OVERLAY, "skills", n, "SKILL.md"); mkdirp(path.dirname(dest)); }
      else if (kind === "workflow") { dest = path.join(OVERLAY, "workflows", n + ".yaml"); mkdirp(path.join(OVERLAY, "workflows")); }
      else if (kind === "guardrail") { dest = path.join(OVERLAY, "guardrails.md"); }
      else if (kind === "script") { dest = path.join(OVERLAY, "scripts", n + ".sh"); mkdirp(path.join(OVERLAY, "scripts")); }
      else { const folder = kind === "agent" ? "agents" : kind === "command" ? "commands" : "rules"; dest = path.join(OVERLAY, folder, n + ".md"); mkdirp(path.join(OVERLAY, folder)); }
      const checked = safeJoin(OVERLAY, path.relative(OVERLAY, dest));
      if (!checked) return toolResult({ error: "path" }, true);
      fs.writeFileSync(checked, body);
      // Overlay packs are documented to take effect immediately, so the catalog
      // cache must be dropped here or the next list_packs would miss the pack.
      invalidateCatalog();
      logEvent("overlay_add", { kind, name: n, size: body.length, path: checked });
      return toolResult({ written: checked, name: n, kind });
    }
    case "pack_disable": {
      const n = String(args.name || "");
      if (n) disabled.add(n);
      invalidateCatalog();
      logEvent("pack_disable", { name: n });
      return toolResult({ disabled: [...disabled] });
    }
    case "pack_enable": {
      const n = String(args.name || "");
      disabled.delete(n);
      invalidateCatalog();
      logEvent("pack_enable", { name: n });
      return toolResult({ disabled: [...disabled] });
    }
    case "client_snippet": {
      const id = String(args.client || "hermes");
      const url = `http://${HOST}:${PORT}/mcp`;
      return toolResult({ client: id, known: CLIENTS[id] || CLIENTS.grok, url, snippet: { "skeinlet": { url, headers: { Accept: "application/json, text/event-stream" } } } });
    }
    default:
      return toolResult({ error: "unknown tool " + name }, true);
  }
}

function rpc(body, ctx) {
  const c = ctx || {};
  const id = body?.id ?? 1;
  const method = body?.method;
  if (method === "initialize") {
    const ci = (body.params && body.params.clientInfo) || {};
    rememberCaller(c.conn, c.remote, ci);
    const declared = String(ci.name || "");
    if (declared) {
      c.client = declared;
      c.client_version = String(ci.version || "");
      c.client_src = "declared";
    }
    appendLog({
      kind: "connect", rid: c.rid || "", via: c.via || "mcp-http",
      client: c.client || "unknown", client_src: c.client_src || "none",
      client_version: c.client_version || "",
      declared_client: declared, declared_version: String(ci.version || ""),
      session_id: c.session_id || "", origin: c.origin || "", referer: c.referer || "", ua: c.ua || "",
      protocol_version: String((body.params && body.params.protocolVersion) || ""),
      capabilities: Object.keys((body.params && body.params.capabilities) || {}).slice(0, 12),
    });
    return { jsonrpc: "2.0", id, result: { protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "skeinlet", version: VERSION }, instructions: "Call route_user_query or auto_orchestrate FIRST with the full user text. Do not drop words. Use compress_context before loading many packs. Overlay is for user-added packs." } };
  }
  if (method === "notifications/initialized" || method === "notifications/cancelled") return null;
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: tools().map((t) => ({ name: t.name, description: t.description, inputSchema: TOOL_SCHEMAS[t.name] || { type: "object", additionalProperties: true } })) } };
  if (method === "tools/call") {
    const name = String((body.params && body.params.name) || "");
    const args = (body.params && body.params.arguments) || {};
    // A tools/call without a tool name is a malformed request (-32602), not an
    // "unknown tool" result. Reporting it as a tool result made the error look
    // like a server fault instead of a caller mistake.
    if (!name) return { jsonrpc: "2.0", id, error: { code: -32602, message: "Invalid params: tools/call requires params.name" } };
    if (args === null || typeof args !== "object" || Array.isArray(args)) {
      return { jsonrpc: "2.0", id, error: { code: -32602, message: "Invalid params: params.arguments must be an object" } };
    }
    const known = tools().some((t) => t.name === name);
    if (!known) return { jsonrpc: "2.0", id, error: { code: -32602, message: "Invalid params: unknown tool " + name } };
    return { jsonrpc: "2.0", id, result: traceToolCall(name, args, c) };
  }
  if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
  if (method === "server/discover") return { jsonrpc: "2.0", id, result: { serverInfo: { name: "skeinlet", version: VERSION }, tools: tools().map((t) => t.name), agentCount: catalog().agents.length, skillCount: catalog().skills.length } };
  appendLog({ kind: "rpc", rid: c.rid || "", via: c.via || "mcp-http", client: c.client || "unknown", method: String(method || ""), isError: true, error: "method not found" });
  // A body with no method is an invalid request (-32600), not a missing method.
  const code = method === undefined || method === null || method === "" ? -32600 : -32601;
  const message = code === -32600 ? "Invalid request: missing method" : "Method not found: " + method;
  return { jsonrpc: "2.0", id, error: { code, message } };
}

/* Read a JSON request body with a size cap, a timeout and no throw path.
   A bare req.on("data") chain hangs forever if the client under-sends its
   Content-Length, and an unguarded JSON.parse crashes the process on bad
   input. Every POST route uses this helper so neither can happen. */
const MAX_BODY = 1 << 20; /* 1 MiB */
function readBody(req, res, cb) {
  const chunks = [];
  let size = 0, done = false;
  const finish = (status, payload) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    try {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(payload));
    } catch { /* socket already gone */ }
  };
  const bodyTimeout = Number(process.env.SKEINLET_BODY_TIMEOUT_MS) > 0 ? Number(process.env.SKEINLET_BODY_TIMEOUT_MS) : 15000;
  const timer = setTimeout(() => finish(408, { ok: false, error: "request body timed out" }), bodyTimeout);
  req.on("error", () => finish(400, { ok: false, error: "request body error" }));
  req.on("aborted", () => { done = true; clearTimeout(timer); });
  req.on("data", (c) => {
    if (done) return;
    size += c.length;
    if (size > MAX_BODY) { finish(413, { ok: false, error: "request body too large" }); req.destroy(); return; }
    chunks.push(c);
  });
  req.on("end", () => {
    if (done) return;
    const raw = Buffer.concat(chunks).toString().trim();
    // finish() sets done and clears the timer, so it must be called before any
    // early return that sets done itself. Setting done first made every
    // validation error below a no-op, which left the request hanging.
    if (!raw) { done = true; clearTimeout(timer); return cb({}); }
    let parsed;
    try { parsed = JSON.parse(raw); } catch { return finish(400, { ok: false, error: "invalid JSON body" }); }
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return finish(400, { ok: false, error: "body must be a JSON object" });
    done = true; clearTimeout(timer);
    cb(parsed);
  });
}

const CORS_UNUSED = null; /* security headers are computed per-request in handle() */

function metricsText() {
  const c = catalog();
  const mem = process.memoryUsage();
  return JSON.stringify({ status: "ok", version: VERSION, port: PORT, host: HOST, transport: TRANSPORT, rss_mib: rss(), cpu_pct: cpuPercent(), heap_mib: Math.round(mem.heapUsed / 1048576), heap_total_mib: Math.round(mem.heapTotal / 1048576), uptime_s: Math.round((Date.now() - started) / 1000), counts: { agents: c.agents.length, skills: c.skills.length, commands: c.commands.length, workflows: c.workflows.length, rules: c.rules.length }, overlay: OVERLAY, disabled: [...disabled], node: process.version, home: DATA_HOME, source: DATA_SOURCE }, null, 2);
}

/* df is a subprocess, so it is cached for ten seconds. Disk size does not need
   to be fresher than that, and spawning it per request stalled the event loop. */
let DISK_CACHE = null, DISK_AT = 0;
function diskInfo() {
  const now = Date.now();
  if (DISK_CACHE && now - DISK_AT < 10000) return DISK_CACHE;
  try {
    const out = spawnSync("df", ["-Pk", ROOT], { encoding: "utf8" }).stdout.trim().split("\n");
    const parts = out[out.length - 1].trim().split(/\s+/);
    DISK_CACHE = { total_mib: Math.round(Number(parts[1]) / 1024), used_mib: Math.round(Number(parts[2]) / 1024), free_mib: Math.round(Number(parts[3]) / 1024), use_pct: parts[4] };
    DISK_AT = now;
    return DISK_CACHE;
  } catch { return null; }
}

function gitInfo() {
  const dir = fs.existsSync(path.join(ROOT, ".git")) ? ROOT : null;
  if (!dir) return { repo: false, reason: "not a git checkout" };
  const run = (args) => { try { return spawnSync("git", ["-C", dir, ...args], { encoding: "utf8" }).stdout.trim(); } catch { return ""; } };
  const branch = run(["rev-parse", "--abbrev-ref", "HEAD"]);
  const sha = run(["rev-parse", "--short", "HEAD"]);
  const status = run(["status", "--porcelain"]);
  const remote = run(["remote", "get-url", "origin"]);
  let behind = null, ahead = null;
  try {
    const counts = spawnSync("git", ["-C", dir, "rev-list", "--left-right", "--count", "HEAD...@{u}"], { encoding: "utf8" }).stdout.trim().split(/\s+/);
    ahead = Number(counts[0]); behind = Number(counts[1]);
  } catch { /* no upstream */ }
  return { repo: true, dir, branch, sha, dirty: status.length > 0, changed: status.split("\n").filter(Boolean).length, remote, ahead, behind };
}

function gitUpdate() {
  const info = gitInfo();
  if (!info.repo) return toolResult({ ok: false, error: "not a git checkout" }, true);
  const pull = spawnSync("git", ["-C", ROOT, "pull", "--ff-only"], { encoding: "utf8" });
  const out = (pull.stdout || "") + (pull.stderr || "");
  const ok = pull.status === 0;
  if (ok) setTimeout(() => { try { process.kill(PID, "SIGTERM"); } catch { /* */ } }, 400);
  return toolResult({ ok, output: out.slice(-4000) }, !ok);
}

function handle(req, res) {
  let pathname = "/";
  try { pathname = new URL(req.url || "/", "http://localhost").pathname; } catch { pathname = (req.url || "/").split("?")[0]; }
  if (pathname.length > 1 && pathname.endsWith("/")) pathname = pathname.slice(0, -1);
  const origin = req.headers.origin || "";
  const hostHdr = req.headers.host || (HOST + ":" + PORT);
  const sameOrigin = !!origin && (origin === "http://" + hostHdr || origin === "https://" + hostHdr);
  const remote = (req.socket && req.socket.remoteAddress) || "";
  const loopback = remote === "127.0.0.1" || remote === "::1" || remote === "::ffff:127.0.0.1";
  const trustedLocal = sameOrigin || (!origin && loopback);

  /* Access log: one rid per request ties the HTTP line to the tool lines that
     inherit it, so you can follow a call from socket to tool in one grep. */
  const rid = nextRid();
  const reqStart = Date.now();
  res.on("finish", () => logAccess(req, res, rid, reqStart));

  /* Liveness probe: deliberately reachable from any origin, and it returns
     nothing sensitive (status, version, transport, port). Every other route is
     same-origin or must be explicitly allowlisted below. */
  if (pathname === "/health" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", version: VERSION, transport: TRANSPORT, port: PORT }));
    return;
  }

  /* Local-only MCP server. Same-origin is allowed, and any additional origin has
     to be named explicitly in SKEINLET_ALLOW_ORIGINS. An earlier version allowed
     every origin whenever the request arrived over loopback, which is always the
     case for a loopback-bound server, so the same-origin check did nothing. */
  const extraOrigins = String(process.env.SKEINLET_ALLOW_ORIGINS || "")
    .split(",").map((s) => s.trim()).filter(Boolean);
  const allowOrigin = sameOrigin || extraOrigins.includes(origin) ? origin : "";
  const crossSite = String(req.headers["sec-fetch-site"] || "") === "cross-site";

  if (allowOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowOrigin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Skeinlet-Token");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS, DELETE");
    // Chrome needs this before a page on an allowlisted origin may reach loopback.
    res.setHeader("Access-Control-Allow-Private-Network", "true");
  }

  if (req.method === "OPTIONS") {
    if (origin && !allowOrigin) {
      res.writeHead(403, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "origin not allowed" }));
      return;
    }
    res.writeHead(204); res.end(); return;
  }

  const TOKEN = process.env.SKEINLET_TOKEN || "";
  if (TOKEN && !trustedLocal && allowOrigin) {
    const prot = pathname === "/mcp" || pathname === "/" || pathname === "/action" || pathname.startsWith("/api");
    if (prot) {
      const a = req.headers.authorization || "";
      const x = req.headers["x-skeinlet-token"] || "";
      if (a !== "Bearer " + TOKEN && x !== TOKEN) {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "unauthorized: provide Authorization: Bearer <token> or X-Skeinlet-Token" }));
        return;
      }
    }
  }

  /* A cross-origin page never touches a protected route unless its origin was
     allowlisted, and a browser labelled cross-site is refused outright. */
  if (origin && !allowOrigin) {
    res.writeHead(403, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "origin not allowed" }));
    return;
  }
  if (crossSite) {
    res.writeHead(403, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "cross-site request blocked" }));
    return;
  }

  if ((pathname === "/metrics" || pathname === "/status") && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(metricsText());
    return;
  }
  if (pathname === "/doctor" && req.method === "GET") {
    const c = catalog();
    const mem = process.memoryUsage();
    const disk = diskInfo();
    const git = gitInfo();
    const pidPath = path.join(DATA_HOME, "skeinlet.pid");
    let pid = 0;
    try { pid = Number(fs.readFileSync(pidPath, "utf8") || "0"); } catch { pid = 0; }
    const alive = pid > 0 && process.pid === pid;
    const skillDir = path.join(CATALOG, "skills");
    let skills = 0;
    try { skills = fs.readdirSync(skillDir).length; } catch { skills = 0; }
    const probe = probeClients();
    const checks = [
      { name: "node", ok: Number(process.versions.node.split(".")[0]) >= 18, detail: process.version },
      { name: "home", ok: fs.existsSync(DATA_HOME), detail: DATA_HOME },
      { name: "source", ok: fs.existsSync(path.join(ROOT, "server.mjs")), detail: ROOT },
      { name: "catalog", ok: skills >= 16, detail: skills + " skills" },
      { name: "pid", ok: !!(pid && alive), detail: pid || "none" },
      { name: "health", ok: true, detail: "ok" },
      { name: "port", ok: true, detail: String(PORT) },
      { name: "disk", ok: true, detail: disk ? disk.free_mib + " MiB free (" + disk.use_pct + " used)" : "n/a" },
    ];
    const out = {
      ok: checks.every((x) => x.ok),
      checks,
      clients: probe,
      port: PORT,
      host: HOST,
      transport: TRANSPORT,
      version: VERSION,
      uptime_s: Math.round((Date.now() - started) / 1000),
      rss_mib: rss(),
      heap_mib: Math.round(mem.heapUsed / 1048576),
      cpu_pct: cpuPercent(),
      counts: { agents: c.agents.length, skills: c.skills.length, commands: c.commands.length, workflows: c.workflows.length, rules: c.rules.length },
      overlay: OVERLAY,
      disabled: [...disabled],
      disk,
      git,
    };
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(out));
    return;
  }
  if (pathname === "/stats" && req.method === "GET") {
    const c = catalog();
    const mem = process.memoryUsage();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", version: VERSION, port: PORT, host: HOST, transport: TRANSPORT, rss_mib: rss(), cpu_pct: cpuPercent(), heap_mib: Math.round(mem.heapUsed / 1048576), heap_total_mib: Math.round(mem.heapTotal / 1048576), uptime_s: Math.round((Date.now() - started) / 1000), counts: { agents: c.agents.length, skills: c.skills.length, commands: c.commands.length, workflows: c.workflows.length, rules: c.rules.length }, overlay: OVERLAY, disabled: [...disabled], node: process.version, platform: process.platform, arch: process.arch, home: DATA_HOME, source: DATA_SOURCE }));
    return;
  }
  if (pathname === "/packs" && req.method === "GET") {
    const c = catalog();
    const all = [];
    for (const a of c.agents) all.push({ ...a, kind: "agent" });
    for (const s of c.skills) all.push({ ...s, kind: "skill" });
    for (const co of c.commands) all.push({ ...co, kind: "command" });
    for (const w of c.workflows) all.push({ ...w, kind: "workflow" });
    for (const r of c.rules) all.push({ ...r, kind: "rule" });
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ packs: all, total: all.length, overlay: OVERLAY }));
    return;
  }
  if (pathname === "/logs" && req.method === "GET") {
    const p = path.join(STATE, "traces.jsonl");
    const t = read(p) || "";
    const lines = t.split("\n").filter(Boolean).slice(-100);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ lines }));
    return;
  }
  if (pathname === "/config" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ port: PORT, host: HOST, transport: TRANSPORT, catalog: CATALOG, overlay: OVERLAY, state: STATE, home: DATA_HOME, source: DATA_SOURCE, version: VERSION, disabled: [...disabled] }));
    return;
  }
  if (pathname === "/catalog" && req.method === "GET") {
    const c = catalog();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      agents: c.agents.map((x) => ({ name: x.name, description: x.description, source: x.source })),
      skills: c.skills.map((x) => ({ name: x.name, description: x.description, source: x.source })),
      commands: c.commands.map((x) => ({ name: x.name, description: x.description, source: x.source })),
      workflows: c.workflows.map((x) => ({ name: x.name, description: x.description, source: x.source })),
      rules: c.rules.map((x) => ({ name: x.name, description: x.description, source: x.source })),
      overlay: OVERLAY,
      disabled: [...disabled],
    }));
    return;
  }
  if (pathname === "/pack" && req.method === "GET") {
    const url = new URL(req.url || "", `http://${req.headers.host}`);
    const kind = url.searchParams.get("kind");
    const name = url.searchParams.get("name");
    if (!kind || !name) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "kind and name required" }));
      return;
    }
    const p = getBody(kind, name);
    if (!p) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "pack not found" }));
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(p));
    return;
  }
  if (pathname === "/ui/pack" && req.method === "POST") {
    return readBody(req, res, (body) => {
      try {
        const n = String(body.name || "");
        if (body.action === "disable" && n) disabled.add(n);
        if (body.action === "enable" && n) disabled.delete(n);
        invalidateCatalog();
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ disabled: [...disabled] }));
      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: String(e.message) }));
      }
    });
    return;
  }
  if (pathname === "/clients" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ clients: probeClients(), url: `http://${HOST}:${PORT}/mcp` }));
    return;
  }
  if (pathname === "/clients/register" && req.method === "POST") {
    return readBody(req, res, (body) => {
      const results = regAll({ url: `http://${HOST}:${PORT}/mcp`, stdioArgs: [path.join(ROOT, "server.mjs")], only: body.clients || null });
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ results, ok: results.every((r) => r.ok) }));
    });
    return;
  }
  // ---- desktop app API (v2) ----
  if (pathname === "/api/summary" && req.method === "GET") {
    const c = catalog();
    const mem = process.memoryUsage();
    const disk = diskInfo();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      status: "ok",
      version: VERSION,
      pid: PID,
      port: PORT,
      host: HOST,
      transport: TRANSPORT,
      uptime_s: Math.round((Date.now() - started) / 1000),
      started_at: started,
      rss_mib: rss(),
      cpu_pct: cpuPercent(),
      heap_mib: Math.round(mem.heapUsed / 1048576),
      heap_total_mib: Math.round(mem.heapTotal / 1048576),
      external_mib: Math.round(mem.external / 1048576),
      counts: { agents: c.agents.length, skills: c.skills.length, commands: c.commands.length, workflows: c.workflows.length, rules: c.rules.length, total: c.agents.length + c.skills.length + c.commands.length + c.workflows.length + c.rules.length },
      tools: tools().length,
      disabled: [...disabled],
      paths: { catalog: CATALOG, overlay: OVERLAY, state: STATE, source: DATA_SOURCE, home: DATA_HOME },
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      disk,
    }));
    return;
  }
  if (pathname === "/api/metrics" && req.method === "GET") {
    sampleMetrics();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ window: METRIC_WINDOW, samples: metricSamples, now: Date.now() }));
    return;
  }
  if (pathname === "/api/tools" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ total: tools().length, tools: tools().map((t, i) => ({ ...t, index: i + 1 })) }));
    return;
  }
  if (pathname === "/api/packs" && req.method === "GET") {
    const c = catalog();
    const all = [];
    for (const a of c.agents) all.push({ ...a, kind: "agent" });
    for (const s of c.skills) all.push({ ...s, kind: "skill" });
    for (const co of c.commands) all.push({ ...co, kind: "command" });
    for (const w of c.workflows) all.push({ ...w, kind: "workflow" });
    for (const r of c.rules) all.push({ ...r, kind: "rule" });
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ total: all.length, overlay: OVERLAY, packs: all }));
    return;
  }
  if (pathname === "/api/pack" && req.method === "GET") {
    const url = new URL(req.url || "", `http://${req.headers.host}`);
    const kind = url.searchParams.get("kind");
    const name = url.searchParams.get("name");
    if (!kind || !name) { res.writeHead(400, { "Content-Type": "application/json" }); res.end(JSON.stringify({ error: "kind and name required" })); return; }
    const p = getBody(kind, name);
    if (!p) { res.writeHead(404, { "Content-Type": "application/json" }); res.end(JSON.stringify({ error: "pack not found" })); return; }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(p));
    return;
  }
  if (pathname === "/api/clients" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ clients: probeClients(), url: `http://${HOST}:${PORT}/mcp`, stdio: [path.join(ROOT, "server.mjs")] }));
    return;
  }
  if (pathname === "/api/guardrails" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ body: read(path.join(CATALOG, "guardrails.md")) || "" }));
    return;
  }
  if (pathname === "/api/git" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(gitInfo()));
    return;
  }
  if (pathname === "/api/logs" && req.method === "GET") {
    const url = new URL(req.url || "", `http://${req.headers.host}`);
    const n = Math.min(Number(url.searchParams.get("n")) || 200, 2000);
    const kind = url.searchParams.get("kind") || "";
    const tool = url.searchParams.get("tool") || "";
    const file = LOG_FILE;
    const alt = path.join(path.dirname(STATE), "logs", "server.log");
    const target = fs.existsSync(file) ? file : alt;
    const text = read(target) || "";
    const rawLines = text.split("\n").filter(Boolean);
    const parsed = [];
    for (const l of rawLines) { try { parsed.push(JSON.parse(l)); } catch { parsed.push({ kind: "raw", msg: l }); } }
    const rows = parsed.filter((e) =>
      (!kind || e.kind === kind) && (!tool || e.tool === tool));
    // `lines` stays human-readable for the tail view; `entries` is the structured
    // form the dashboard renders as a table.
    const lines = rows.slice(-n).map((e) => {
      const t = String(e.ts || "").slice(11, 23);
      if (e.kind === "http") return `${t} http  ${e.method} ${e.path} -> ${e.status} ${e.dur_ms}ms (${e.client || "?"})`;
      if (e.kind === "tool") return `${t} tool  ${e.tool} ${e.duration_ms}ms in=${e.bytes_in}B out=${e.bytes_out}B ~${(e.est_tokens_in || 0) + (e.est_tokens_out || 0)}tok ${e.client || "?"}${e.isError ? " ERROR " + (e.error || "") : ""}`;
      if (e.kind === "connect") return `${t} hello ${e.client} ${e.client_version || ""} via ${e.via} proto=${e.protocol_version || "?"}`;
      if (e.kind === "event") return `${t} event ${e.evt} ${JSON.stringify(Object.fromEntries(Object.entries(e).filter(([k]) => !["ts","pid","kind","evt"].includes(k))))}`;
      return `${t} ${e.kind || "log"} ${JSON.stringify(e).slice(0, 300)}`;
    });
    const byKind = {};
    for (const e of parsed) { const k = e.kind || "other"; byKind[k] = (byKind[k] || 0) + 1; }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ file: target, total: parsed.length, matched: rows.length, by_kind: byKind, kinds: ["http","tool","connect","event","rpc","rpc_in","action","raw"], lines, entries: rows.slice(-n) }));
    return;
  }
  if (pathname === "/api/traces" && req.method === "GET") {
    const p = path.join(STATE, "traces.jsonl");
    const text = read(p) || "";
    const lines = text.split("\n").filter(Boolean);
    const parsed = lines.map((l) => { try { return JSON.parse(l); } catch { return { raw: l }; } });
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ total: parsed.length, file: p, traces: parsed.slice(-300) }));
    return;
  }
  if (pathname === "/api/activity" && req.method === "GET") {
    const p = path.join(STATE, "traces.jsonl");
    const text = read(p) || "";
    const lines = text.split("\n").filter(Boolean);
    const events = [];
    for (const l of lines) { try { events.push(JSON.parse(l)); } catch { /* skip malformed */ } }
    const byMode = {}, byTool = {}, byClient = {}, byVia = {}, hourly = {};
    let tokIn = 0, tokOut = 0, errs = 0;
    const durs = [];
    for (const e of events) {
      if (e.mode) byMode[e.mode] = (byMode[e.mode] || 0) + 1;
      if (e.tool) byTool[e.tool] = (byTool[e.tool] || 0) + 1;
      if (e.client) byClient[e.client] = (byClient[e.client] || 0) + 1;
      if (e.via) byVia[e.via] = (byVia[e.via] || 0) + 1;
      tokIn += Number(e.est_tokens_in) || 0;
      tokOut += Number(e.est_tokens_out) || 0;
      if (e.isError) errs++;
      if (typeof e.duration_ms === "number") durs.push(e.duration_ms);
      if (typeof e.ts === "string" && e.ts.length >= 13) { const h = e.ts.slice(11, 13); hourly[h] = (hourly[h] || 0) + 1; }
    }
    const pct = (q) => {
      if (!durs.length) return 0;
      const s = durs.slice().sort((a, b) => a - b);
      return Math.round(s[Math.min(s.length - 1, Math.round(q * (s.length - 1)))] * 10) / 10;
    };
    const hours = [];
    for (let i = 0; i < 24; i++) { const hh = String(i).padStart(2, "0"); hours.push({ hour: hh, count: hourly[hh] || 0 }); }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      total: events.length, byMode, byTool, byClient, byVia, hourly: hours,
      totals: {
        calls: events.length,
        distinct_tools: Object.keys(byTool).length,
        errors: errs,
        est_tokens_in: tokIn,
        est_tokens_out: tokOut,
        est_tokens_total: tokIn + tokOut,
        p50_ms: pct(0.5), p95_ms: pct(0.95),
        distinct_clients: Object.keys(byClient).length,
        first_event: events.length ? events[0].ts : "",
        last_event: events.length ? events[events.length - 1].ts : "",
      },
      recent: events.slice(-40),
    }));
    return;
  }
  if (pathname === "/api/action" && req.method === "POST") {
    return readBody(req, res, (body) => {
      const action = String(body.action || "");
      if (!action) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: "missing action" }));
        return;
      }
      /* Dashboard calls used to bypass the audit trail entirely: callTool() ran
         with no trace, so a pack created from the UI was invisible. Now every
         dispatched action goes through traceToolCall with via=dashboard-api and
         the same rid as the HTTP line, so UI and MCP traffic are comparable. */
      const actx = callerCtx(req, "dashboard-api");
      actx.rid = rid;
      const disp = (nm, ar) => traceToolCall(nm, ar || {}, actx);
      let result = null;
      if (action === "pack_add") result = disp("pack_add", body.args);
      else if (action === "pack_remove") result = disp("pack_remove", body.args);
      else if (action === "pack_enable") result = disp("pack_enable", body.args);
      else if (action === "pack_disable") result = disp("pack_disable", body.args);
      else if (action === "client_register") {
        const results = regAll({ url: `http://${HOST}:${PORT}/mcp`, stdioArgs: [path.join(ROOT, "server.mjs")], only: (body.args && body.args.clients) || null, uninstall: !!(body.args && body.args.uninstall) });
        result = toolResult({ results, ok: results.every((r) => r.ok) });
        logEvent("client_register", { rid, client: actx.client, uninstall: !!(body.args && body.args.uninstall), only: (body.args && body.args.clients) || "all", ok: results.every((r) => r.ok) });
      }
      else if (action === "trace_clear") result = disp("trace_clear", {});
      else if (["route_user_query","auto_orchestrate","auto_orchestrate_execute","search_catalog","compress_context","improve_propose","echo_instruction","guardrail_check","trace_read","trace_summary","logs_read","get_pack","list_packs","server_stats"].includes(action)) result = disp(action, body.args);
      else if (action === "server_stop") { result = toolResult({ stopping: true }); logEvent("server_stop", { rid, client: actx.client }); setTimeout(() => { try { process.kill(PID, "SIGTERM"); } catch { /* */ } }, 150); }
      else if (action === "server_restart") { result = toolResult({ restarting: true }); logEvent("server_restart", { rid, client: actx.client }); setTimeout(() => { try { process.kill(PID, "SIGTERM"); } catch { /* */ } }, 150); }
      else if (action === "git_update") { result = gitUpdate(); logEvent("git_update", { rid, client: actx.client, ok: !(result && result.isError) }); }
      else { appendLog({ kind: "action", rid, via: "dashboard-api", client: actx.client, action, isError: true, error: "unknown action" }); res.writeHead(400, { "Content-Type": "application/json" }); res.end(JSON.stringify({ ok: false, error: "unknown action " + action })); return; }
      const text = result && result.content && result.content[0] ? result.content[0].text : "";
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: !(result && result.isError), action, result: text }));
    });
  }
  if ((pathname === "/ui" || pathname === "/ui/index.html") && req.method === "GET") {
    const html = read(UI_FILE) || "<p>ui missing</p>";
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
    return;
  }
  if ((pathname === "/mcp" || pathname === "/") && req.method === "DELETE") {
    res.writeHead(204); res.end(); return;
  }
  if ((pathname === "/mcp" || pathname === "/") && req.method === "POST") {
    const mctx = callerCtx(req, "mcp-http");
    mctx.rid = rid;
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString();
      appendLog({ kind: "rpc_in", rid, via: "mcp-http", client: mctx.client, bytes: Buffer.byteLength(raw) });
      let body;
      try { body = JSON.parse(raw || "{}"); }
      catch { appendLog({ kind: "rpc", rid, via: "mcp-http", client: mctx.client, isError: true, error: "parse error" }); res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } })); return; }
      let out;
      try { out = rpc(body, mctx); }
      catch (e) { appendLog({ kind: "rpc", rid, via: "mcp-http", client: mctx.client, method: String(body?.method || ""), isError: true, error: String((e && e.message) || e).slice(0, 200) }); res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify({ jsonrpc: "2.0", id: body?.id ?? null, error: { code: -32603, message: "Internal error: " + ((e && e.message) || e) } })); return; }
      if (!out) { res.writeHead(202); res.end(); return; }
      res.writeHead(200, { "Content-Type": "application/json", "Accept": "application/json, text/event-stream" });
      res.end(JSON.stringify(out));
    });
    return;
  }
  /* Static assets for the control deck (screenshots, diagrams) served from
     docs/assets so medium-zoom and share previews have real files to open. */
  if (pathname.startsWith("/docs/assets") && req.method === "GET") {
    const rel = path.join(ROOT, pathname);
    try {
      if (!fs.existsSync(rel) || !fs.statSync(rel).isFile()) throw new Error("not a file");
    } catch {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "asset not found" }));
      return;
    }
    const ext = path.extname(rel).toLowerCase();
    const type = { ".png": "image/png", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp" }[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" });
    res.end(fs.readFileSync(rel));
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "not found" }));
}

const _tty = !!process.stderr.isTTY && !process.env.NO_COLOR;
const _c = (code, s) => (_tty ? `\x1b[${code}m${s}\x1b[0m` : String(s));

function _packCount() {
  try {
    const c = catalog();
    return ["agents", "skills", "commands", "workflows", "rules"]
      .reduce((n, k) => n + (Array.isArray(c[k]) ? c[k].length : 0), 0);
  } catch { return undefined; }
}

function printBanner() {
  const stats = { packs: _packCount(), tools: tools().length, deps: 0 };
  for (const row of bannerRows(VERSION, stats)) console.error(bannerLine(row, _tty));
}

if (TRANSPORT === "stdio") {
  const rl = await import("node:readline");
  const inp = rl.createInterface({ input: process.stdin });
  inp.on("line", (line) => {
    if (!line.trim()) return;
    try {
      const out = rpc(JSON.parse(line), { via: "stdio", client: "stdio", client_src: "transport", rid: nextRid() });
      if (out) process.stdout.write(JSON.stringify(out) + "\n");
    } catch (e) {
      process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: String(e.message) } }) + "\n");
    }
  });
  printBanner();
  console.error(_c(2, `  stdio · catalog=${CATALOG}`));
} else {
  mkdirp(STATE); mkdirp(OVERLAY);
  const server = http.createServer(handle);

  /* A client that disconnects mid-request, or a socket error, used to surface as
     an uncaught ECONNRESET and take the whole process down. These guards turn
     those into log lines instead. clientError answers a malformed HTTP request
     with 400 and closes only that socket. */
  server.on("clientError", (err, socket) => {
    try {
      if (socket.writable) socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
      else socket.destroy();
    } catch { /* socket already gone */ }
    logEvent("client_error", { code: err && err.code ? err.code : "unknown", message: String(err && err.message || "").slice(0, 120) });
  });
  server.on("error", (err) => {
    if (err && err.code === "EADDRINUSE") {
      console.error(_c(31, "✖ ") + `port ${PORT} is already in use. Set PORT=<other> and retry.`);
      process.exit(1);
    }
    console.error(_c(31, "✖ ") + "server error: " + (err && err.message));
  });
  process.on("uncaughtException", (err) => {
    logEvent("uncaught_exception", { message: String(err && err.message || err).slice(0, 200), code: err && err.code ? err.code : "" });
    console.error(_c(33, "⚠ ") + "uncaught exception handled, process kept alive: " + (err && err.message));
  });
  process.on("unhandledRejection", (reason) => {
    logEvent("unhandled_rejection", { message: String(reason && reason.message || reason).slice(0, 200) });
    console.error(_c(33, "⚠ ") + "unhandled rejection handled, process kept alive: " + (reason && reason.message || reason));
  });

  server.listen(PORT, HOST, () => {
    printBanner();
    console.error(_c(32, "✔ ") + "HTTP       " + `http://${HOST}:${PORT}/mcp`);
    console.error("  " + _c(1, "Dashboard:") + " " + `http://${HOST}:${PORT}/ui`);
    console.error("  " + _c(1, "Health:") + "    " + `http://${HOST}:${PORT}/health`);
    console.error("  " + _c(2, "Transport: http · Home: " + DATA_HOME));
  });
  sampleMetrics();
  const sampler = setInterval(sampleMetrics, 2000);
  sampler.unref();
}
