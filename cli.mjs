#!/usr/bin/env node
/**
 * skeinlet CLI, full native command set.
 * Zero npm. Node stdlib only.
 * Presentation matches OmniRoute: banner, cyan headings, ✔/✖/⚠, grid tables.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import * as ui from "./lib/ui.mjs";
import { registerAll, probeClients } from "./lib/clients.mjs";

const ROOT = import.meta.dirname;
const HOME = os.homedir();
const VERSION = pkgVersion();

function locPath() { return path.join(HOME, ".config", "skeinlet", "install.json"); }
function readLoc() { try { return JSON.parse(fs.readFileSync(locPath(), "utf8")); } catch { return null; } }
function writeLoc(obj) {
  const p = locPath();
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + "\n");
}
function defaultHome() { return path.join(HOME, ".skeinlet"); }
function pkgVersion() {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version; }
  catch { return "0.1.0"; }
}

// Banner stats are computed once: tools from the shared constant, packs counted
// from the catalog that ships with this source tree (never touches the server).
function packTotal() {
  const base = path.join(ROOT, "catalog");
  let total = 0;
  for (const kind of ["agents", "skills", "commands", "workflows", "rules"]) {
    try {
      // skills are directories (skills/<name>/SKILL.md); the rest are flat files
      const entries = fs.readdirSync(path.join(base, kind), { withFileTypes: true });
      total += entries.filter((e) => e.isDirectory() || /\.(md|ya?ml)$/.test(e.name)).length;
    } catch { /* missing kind dir is fine */ }
  }
  return total || undefined;
}
const STATS = Object.freeze({ tools: ui.TOOL_COUNT, packs: packTotal(), deps: 0 });
function alive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch { return false; }
}
function pidFile(home) { return path.join(home, "supervisor", "server.pid"); }
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
const baseUrl = (r) => `http://${r.host}:${r.port}`;

function parse(argv) {
  const a = argv.slice(2);
  const kv = {}; const flags = new Set(); const rest = [];
  let cmd = "help";
  for (let i = 0; i < a.length; i++) {
    if (i === 0 && !a[i].startsWith("-")) { cmd = a[i]; continue; }
    if (a[i] === "--json") { flags.add("--json"); rest.push(a[i]); continue; }
    if (a[i].startsWith("--output=")) { kv.output = a[i].split("=")[1]; continue; }
    if (a[i] === "--output" && a[i + 1]) { kv.output = a[++i]; continue; }
    if (a[i] === "--no-color") { process.env.NO_COLOR = "1"; continue; }
    if ((a[i] === "--dir" || a[i] === "--port" || a[i] === "--host" || a[i] === "--set") && a[i + 1]) {
      kv[a[i].slice(2)] = a[++i]; continue;
    }
    if (a[i].startsWith("--")) { flags.add(a[i]); rest.push(a[i]); continue; }
    rest.push(a[i]);
  }
  return { cmd, kv, flags, rest };
}

function isJson(o) { return o.flags.has("--json") || o.kv.output === "json"; }
function outOpts(o) { return { json: isJson(o), output: isJson(o) ? "json" : (o.kv.output || undefined) }; }

function resolve() {
  const loc = readLoc() || {};
  const home = process.env.SKEINLET_HOME || loc.home || defaultHome();
  const source = process.env.SKEINLET_SOURCE || loc.source || ROOT;
  const port = Number(process.env.PORT) || Number(loc.port) || 9999;
  const host = process.env.HOST || loc.host || "127.0.0.1";
  return { home, source, port, host, loc };
}

function get(pathName, r, timeout = 1500) {
  return new Promise((resolve) => {
    const req = http.get({ host: r.host, port: r.port, path: pathName, timeout }, (res) => {
      const c = []; res.on("data", (x) => c.push(x)); res.on("end", () => {
        try { resolve({ ok: res.statusCode === 200, body: JSON.parse(Buffer.concat(c).toString()) }); }
        catch { resolve({ ok: false, body: null }); }
      });
    });
    req.on("error", () => resolve({ ok: false, body: null }));
    req.on("timeout", () => { req.destroy(); resolve({ ok: false, body: null }); });
  });
}

function toolText(m) {
  try { return m.body.result.content.map((c) => c.text).join("\n"); }
  catch { return JSON.stringify(m.body, null, 2); }
}

function showObject(title, obj) {
  ui.heading(title);
  const rows = Object.entries(obj || {}).map(([k, v]) => ({
    k,
    v: v && typeof v === "object" ? JSON.stringify(v) : String(v),
  }));
  ui.table(rows, [{ header: "Field", key: "k", width: 12 }, { header: "Value", key: "v" }]);
}

async function start(showBanner = true) {
  const r = resolve();
  if (showBanner) ui.banner(VERSION, STATS);
  fs.mkdirSync(path.join(r.home, "supervisor"), { recursive: true });
  fs.mkdirSync(path.join(r.home, "logs"), { recursive: true });
  fs.mkdirSync(path.join(r.home, "overlay"), { recursive: true });
  fs.mkdirSync(path.join(r.home, "state"), { recursive: true });
  const pf = pidFile(r.home);
  const old = Number(fs.existsSync(pf) ? fs.readFileSync(pf, "utf8") : 0);
  if (old && alive(old)) {
    ui.warn(`already running (PID ${old})`);
    ui.kv("MCP", `${baseUrl(r)}/mcp`);
    ui.kv("Dashboard", `${baseUrl(r)}/ui`);
    return;
  }
  if (old && !alive(old)) try { fs.unlinkSync(pf); } catch { /* */ }
  const log = fs.openSync(path.join(r.home, "logs", "server.log"), "a");
  const child = spawn(process.execPath, [path.join(r.source, "server.mjs")], {
    detached: true,
    stdio: ["ignore", log, log],
    env: {
      ...process.env,
      TRANSPORT: "http",
      PORT: String(r.port),
      HOST: r.host,
      CATALOG_DIR: path.join(r.source, "catalog"),
      OVERLAY_DIR: path.join(r.home, "overlay"),
      STATE_DIR: path.join(r.home, "state"),
    },
    cwd: r.source,
  });
  child.unref();
  fs.closeSync(log);
  fs.writeFileSync(pf, String(child.pid) + "\n");
  const deadline = Date.now() + 8000;
  let healthy = false;
  while (Date.now() < deadline) {
    const h = await get("/health", r);
    if (h.ok) { healthy = true; break; }
    await sleep(80);
  }
  if (healthy) ui.ok(`skeinlet started in background (PID ${child.pid})`);
  else ui.warn(`started (PID ${child.pid}) but /health has not answered yet`);
  ui.kv("Dashboard", `${baseUrl(r)}/ui`);
  ui.kv("MCP", `${baseUrl(r)}/mcp`);
  ui.kv("Health", `${baseUrl(r)}/health`);
  ui.kv("Transport", "http");
  ui.kv("Home", r.home);
  ui.info("  stop: skeinlet stop · logs: skeinlet logs · status: skeinlet status");
}

async function stop(quiet = false) {
  const r = resolve();
  const pf = pidFile(r.home);
  const pid = Number(fs.existsSync(pf) ? fs.readFileSync(pf, "utf8") : 0);
  if (!pid) { if (!quiet) ui.info("not running"); return; }
  if (!alive(pid)) {
    try { fs.unlinkSync(pf); } catch { /* */ }
    if (!quiet) ui.warn(`removed stale pid file (PID ${pid} was gone)`);
    return;
  }
  try { process.kill(pid, "SIGTERM"); } catch { /* */ }
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline && alive(pid)) await sleep(50);
  if (alive(pid)) { try { process.kill(pid, "SIGKILL"); } catch { /* */ } }
  try { fs.unlinkSync(pf); } catch { /* */ }
  if (!quiet) ui.ok(`stopped (PID ${pid})`);
}

async function status(o) {
  const r = resolve();
  const pid = Number(fs.existsSync(pidFile(r.home)) ? fs.readFileSync(pidFile(r.home), "utf8") : 0);
  const health = await get("/health", r);
  const metrics = await get("/metrics", r);
  const running = !!(pid && alive(pid));
  const data = {
    running, pid: running ? pid : null, stale: !!(pid && !alive(pid)),
    home: r.home, source: r.source, port: r.port, host: r.host, transport: "http",
    url: `${baseUrl(r)}/mcp`, ui: `${baseUrl(r)}/ui`, health: health.ok ? health.body : null,
    metrics: metrics.ok ? metrics.body : null,
  };
  if (isJson(o)) { ui.emit(data, outOpts(o)); return; }
  ui.banner(VERSION, STATS);
  if (running) ui.ok(`skeinlet is running (PID ${pid})`);
  else ui.bad("skeinlet is not running");
  const h = health.ok ? health.body : {};
  const m = metrics.ok ? metrics.body : {};
  ui.table([
    { k: "PID", v: running ? String(pid) : ", " },
    { k: "MCP", v: `${baseUrl(r)}/mcp` },
    { k: "Dashboard", v: `${baseUrl(r)}/ui` },
    { k: "Health", v: health.ok ? "ok" : "unreachable" },
    { k: "Uptime", v: m.uptime_s != null ? `${m.uptime_s}s` : ", " },
    { k: "Memory", v: m.rss_mib != null ? `${m.rss_mib} MiB RSS · ${m.heap_mib ?? "?"} MiB heap` : ", " },
    { k: "Transport", v: m.transport || h.transport || "http" },
    { k: "Node", v: m.node || h.node || process.version },
    { k: "Home", v: r.home },
    { k: "Source", v: r.source },
  ], [{ header: "Field", key: "k", width: 10 }, { header: "Value", key: "v" }]);
  const counts = m.counts || h.counts;
  if (counts) {
    ui.heading("Catalog");
    ui.table([
      { kind: "agents", n: counts.agents },
      { kind: "skills", n: counts.skills },
      { kind: "commands", n: counts.commands },
      { kind: "workflows", n: counts.workflows },
      { kind: "rules", n: counts.rules },
    ], [{ header: "Kind", key: "kind", width: 10 }, { header: "Count", key: "n", width: 6 }]);
  }
  if (!running) ui.hint("skeinlet start");
}

async function doctor(o) {
  const r = resolve();
  const pid = Number(fs.existsSync(pidFile(r.home)) ? fs.readFileSync(pidFile(r.home), "utf8") : 0);
  const health = await get("/health", r);
  const loc = readLoc();
  let disk = "n/a";
  try {
    const df = spawnSync("df", ["-Pk", r.home], { encoding: "utf8" }).stdout.trim().split("\n").pop();
    disk = Math.round(Number(df.trim().split(/\s+/)[3]) / 1024) + " MiB free";
  } catch { /* */ }
  const skills = fs.existsSync(path.join(r.source, "catalog", "skills"))
    ? fs.readdirSync(path.join(r.source, "catalog", "skills")).length : 0;
  const logf = path.join(r.home, "logs", "server.log");
  const checks = [
    ["node", Number(process.versions.node.split(".")[0]) >= 18, process.version],
    ["home", fs.existsSync(r.home), r.home],
    ["source", fs.existsSync(path.join(r.source, "server.mjs")), r.source],
    ["catalog", skills >= 16, skills + " skills"],
    ["pid", !!(pid && alive(pid)), pid || "none"],
    ["health", health.ok, health.ok ? "ok" : "down"],
    ["port", true, String(r.port)],
    ["locator", !!loc, locPath()],
    ["logs", fs.existsSync(path.join(r.home, "logs")), logf],
    ["disk", true, disk],
    ["wrapper", fs.existsSync(path.join(HOME, ".local", "bin", "skeinlet")), "~/.local/bin/skeinlet"],
  ];
  const clients = probeClients();
  let fail = 0;
  for (const [name, okv] of checks) if (!okv) fail++;
  if (isJson(o)) {
    ui.emit({
      ok: fail === 0, failed: fail,
      checks: Object.fromEntries(checks.map(([n, k, d]) => [n, { ok: !!k, detail: d }])),
      clients, home: r.home, source: r.source, port: r.port,
    }, outOpts(o));
    return;
  }
  ui.banner(VERSION, STATS);
  ui.heading("Doctor");
  ui.table(checks.map(([name, okv, detail]) => ({ name, result: okv ? "✔ ok" : "✖ fail", detail })),
    [
      { header: "Check", key: "name", width: 10 },
      { header: "Result", key: "result", width: 7, color: (s) => (s.includes("✔") ? ui.green(s) : ui.red(s)) },
      { header: "Detail", key: "detail" },
    ]);
  if (fail) ui.bad(`${fail} check${fail === 1 ? "" : "s"} failed`);
  else ui.ok("all checks passed");

  ui.heading("Clients");
  ui.table(clients.map((c) => ({
    client: c.client,
    state: c.registered ? "✔ registered" : (c.config_present ? "· config only" : "· not set up"),
    file: c.file || c.config_path || "",
  })), [
    { header: "Client", key: "client", width: 14 },
    { header: "State", key: "state", width: 15, color: (s) => (s.includes("✔") ? ui.green(s) : ui.dim(s)) },
    { header: "Config", key: "file" },
  ]);
  if (fail) process.exitCode = 1;
}

function logs() {
  const r = resolve();
  const f = path.join(r.home, "logs", "server.log");
  ui.heading("Server log");
  ui.info(f);
  if (!fs.existsSync(f)) { ui.bad("no log file yet, start the server first"); process.exitCode = 1; return; }
  const n = 80;
  const lines = fs.readFileSync(f, "utf8").split("\n");
  console.log(lines.slice(Math.max(0, lines.length - n)).join("\n"));
}

function clients(o) {
  const r = resolve();
  const url = `${baseUrl(r)}/mcp`;
  const stdio = [path.join(r.source, "server.mjs")];
  const uninstall = o.flags.has("--uninstall");
  const onlyArg = o.rest.find((x) => x.startsWith("--client="));
  const only = onlyArg ? onlyArg.split("=")[1].split(",") : null;
  if (o.flags.has("--dry-run")) {
    const data = { url, stdio, only, uninstall, probe: probeClients() };
    if (isJson(o)) { ui.emit(data, outOpts(o)); return; }
    ui.heading("Client registration (dry run)");
    ui.kv("MCP", url);
    ui.table(probeClients().map((c) => ({
      client: c.client,
      state: c.registered ? "✔ registered" : (c.config_present ? "· config only" : "· not set up"),
      file: c.file || c.config_path || "",
    })), [
      { header: "Client", key: "client", width: 14 },
      { header: "State", key: "state", width: 15, color: (s) => (s.includes("✔") ? ui.green(s) : ui.dim(s)) },
      { header: "Config", key: "file" },
    ]);
    return;
  }
  const results = registerAll({ url, stdioArgs: stdio, uninstall, only });
  ui.heading(uninstall ? "Client unregistration" : "Client registration");
  ui.table(results.map((row) => ({
    client: row.client,
    result: row.ok ? "✔ ok" : "✖ fail",
    file: row.file || row.reason || "",
  })), [
    { header: "Client", key: "client", width: 14 },
    { header: "Result", key: "result", width: 7, color: (s) => (s.includes("✔") ? ui.green(s) : ui.red(s)) },
    { header: "File", key: "file" },
  ]);
  const badN = results.filter((x) => !x.ok).length;
  if (badN) ui.bad(`${badN} client${badN === 1 ? "" : "s"} failed`);
  else ui.ok(`${results.length} client${results.length === 1 ? "" : "s"} ${uninstall ? "unregistered" : "registered"}`);
}

async function update() {
  const r = resolve();
  ui.heading("Update");
  const gitDir = fs.existsSync(path.join(r.source, ".git")) ? r.source : (fs.existsSync(path.join(ROOT, ".git")) ? ROOT : null);
  if (!gitDir) ui.info("no git checkout; skipping pull");
  else {
    ui.info(`git pull --ff-only in ${gitDir}`);
    const pull = spawnSync("git", ["-C", gitDir, "pull", "--ff-only"], { encoding: "utf8" });
    if (pull.stdout) process.stdout.write(ui.dim(pull.stdout));
    if (pull.status) { ui.bad("git pull failed"); if (pull.stderr) process.stderr.write(pull.stderr); process.exitCode = 1; return; }
  }
  const loc = readLoc() || {};
  loc.version = VERSION;
  loc.home = r.home; loc.source = r.source; loc.port = r.port; loc.host = r.host;
  writeLoc(loc);
  ui.ok(`locator updated to v${VERSION}`);
  await stop(true);
  await start(false);
  ui.ok(`updated to v${VERSION}`);
}

function desktop() {
  const r = resolve();
  const url = `${baseUrl(r)}/ui`;
  const script = path.join(r.source, "desktop", "open.sh");
  if (fs.existsSync(script)) {
    const x = spawn("bash", [script, url], { detached: true, stdio: "ignore" });
    x.unref();
  } else {
    const opener = process.platform === "darwin" ? "open" : "xdg-open";
    spawn(opener, [url], { detached: true, stdio: "ignore" }).unref();
  }
  ui.ok("opening the command deck");
  ui.kv("Dashboard", url);
}

function version(o) {
  const r = resolve();
  const data = {
    version: VERSION, node: process.version, home: r.home, source: r.source,
    port: r.port, host: r.host, transport: "http", locator: readLoc(),
  };
  if (isJson(o)) { ui.emit(data, outOpts(o)); return; }
  ui.banner(VERSION, STATS);
  ui.heading("Environment");
  ui.table([
    { k: "version", v: VERSION }, { k: "node", v: process.version },
    { k: "home", v: r.home }, { k: "source", v: r.source },
    { k: "port", v: String(r.port) }, { k: "host", v: r.host },
    { k: "transport", v: "http" }, { k: "locator", v: locPath() },
  ], [{ header: "Key", key: "k", width: 10 }, { header: "Value", key: "v" }]);
}

function configCmd(o) {
  const r = resolve();
  const loc = readLoc() || { home: r.home, source: r.source, port: r.port, host: r.host };
  if (o.kv.set) {
    const [k, ...rest] = o.kv.set.split("=");
    const v = rest.join("=");
    if (k === "home" || k === "source") {
      ui.bad("home/source are read-only after install; reinstall with --dir");
      process.exitCode = 1; return;
    }
    if (k === "port") loc.port = Number(v);
    else if (k === "host") loc.host = v;
    else { ui.bad(`unknown key '${k}' (use port or host)`); process.exitCode = 1; return; }
    writeLoc(loc);
    ui.ok(`set ${k}=${v}`);
  }
  const data = { ...loc, note: "changing home requires reinstall" };
  if (isJson(o)) { ui.emit(data, outOpts(o)); return; }
  ui.heading("Configuration");
  ui.table([
    { k: "home", v: loc.home || r.home }, { k: "source", v: loc.source || r.source },
    { k: "port", v: String(loc.port || r.port) }, { k: "host", v: loc.host || r.host },
    { k: "locator", v: locPath() },
  ], [{ header: "Key", key: "k", width: 10 }, { header: "Value", key: "v" }]);
  ui.info("  change: skeinlet config --set port=9999 | --set host=127.0.0.1");
}

function uninstall(o) {
  ui.heading("Uninstall");
  const x = spawnSync("bash", [path.join(ROOT, "uninstall.sh"), ...o.rest], { stdio: "inherit" });
  process.exit(x.status ?? 1);
}

async function packsCmd(o) {
  const r = resolve();
  const add = o.rest.find((x) => x.startsWith("--add="));
  const remove = o.rest.find((x) => x.startsWith("--remove="));
  if (add) {
    const spec = add.split("=")[1];
    const [kind, ...restParts] = spec.split(":");
    const name = restParts.join(":");
    if (!kind || !name) { ui.bad("usage: skeinlet packs --add=kind:name (kind: agent|skill|command|workflow|rule|guardrail|script)"); process.exitCode = 1; return; }
    const desc = o.rest.find((x) => x.startsWith("--desc="));
    const body = o.rest.find((x) => x.startsWith("--body="));
    if (!body) { ui.bad("usage: skeinlet packs --add=kind:name --body=<pack content> [--desc=desc]"); process.exitCode = 1; return; }
    const b = body.split("=").slice(1).join("=");
    const d = desc ? desc.split("=").slice(1).join("=") : "";
    const m = await mcpCall(r, "pack_add", { kind, name, description: d, body: b });
    const text = toolText(m);
    if (isJson(o)) { try { ui.emit(JSON.parse(text), outOpts(o)); } catch { console.log(text); } return; }
    let obj = null; try { obj = JSON.parse(text); } catch { /* */ }
    if (obj) showObject(`Added ${kind} · ${name}`, obj);
    else { ui.ok(`added ${kind}:${name}`); console.log(text); }
    return;
  }
  if (remove) {
    const spec = remove.split("=")[1];
    const [kind, ...restParts] = spec.split(":");
    const name = restParts.join(":");
    if (!kind || !name) { ui.bad("usage: skeinlet packs --remove=kind:name"); process.exitCode = 1; return; }
    const m = await mcpCall(r, "pack_remove", { kind, name });
    const text = toolText(m);
    if (isJson(o)) { try { ui.emit(JSON.parse(text), outOpts(o)); } catch { console.log(text); } return; }
    let obj = null; try { obj = JSON.parse(text); } catch { /* */ }
    if (obj) showObject(`Removed ${kind} · ${name}`, obj);
    else { ui.ok(`removed ${kind}:${name}`); console.log(text); }
    return;
  }
  const health = await get("/health", r);
  if (!health.ok) { ui.bad("server not running"); ui.hint("skeinlet start"); return; }
  const packs = await get("/packs", r);
  if (!packs.ok) { ui.bad("could not list packs"); return; }
  const d = packs.body;
  if (isJson(o)) { ui.emit(d, outOpts(o)); return; }
  ui.heading("Packs");
  ui.kv("Total", d.total);
  ui.kv("Overlay", d.overlay);
  ui.table(d.packs || [], [
    { header: "Kind", key: "kind", width: 10 },
    { header: "Source", key: "source", width: 7, color: (s) => (String(s) === "overlay" ? ui.cyan(s) : ui.dim(s)) },
    { header: "Name", key: "name", width: 26 },
    { header: "Description", key: "description", width: 60 },
  ]);
}

function mcpRequest(r, obj) {
  return new Promise((resolve) => {
    const req = http.request({ host: r.host, port: r.port, path: "/mcp", method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" } }, (res) => {
      const c = []; res.on("data", (x) => c.push(x)); res.on("end", () => {
        try { resolve({ ok: true, body: JSON.parse(Buffer.concat(c).toString()) }); }
        catch { resolve({ ok: false, body: Buffer.concat(c).toString() }); }
      });
    });
    req.on("error", () => resolve({ ok: false, body: null }));
    req.on("timeout", () => { req.destroy(); resolve({ ok: false, body: null }); });
    req.write(JSON.stringify(obj));
    req.end();
  });
}

async function mcpCall(r, toolName, args) {
  await mcpRequest(r, { jsonrpc: "2.0", id: 0, method: "initialize", params: {} });
  return mcpRequest(r, { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: toolName, arguments: args } });
}

function usage() {
  ui.banner(VERSION, STATS);
  ui.heading("Usage");
  console.log("  " + ui.bold("skeinlet") + " <command> [options]\n");
  ui.table([
    { cmd: "start", desc: "Start the detached MCP server (refuses if a PID is alive)" },
    { cmd: "stop", desc: "SIGTERM, wait, SIGKILL fallback; remove the PID file" },
    { cmd: "restart", desc: "stop + start" },
    { cmd: "status", desc: "PID, /health, catalog counts and URLs" },
    { cmd: "logs", desc: "Tail $HOME/logs/server.log" },
    { cmd: "doctor", desc: "Node, home, catalog, PID, health, port, locator, logs, clients" },
    { cmd: "update", desc: "git pull --ff-only, rewrite locator, restart (no npm)" },
    { cmd: "version", desc: "Version, environment and locator" },
    { cmd: "clients", desc: "Register MCP clients: --client=X | --dry-run | --uninstall" },
    { cmd: "config", desc: "Show config; --set port=N | host=127.0.0.1 (home is read-only)" },
    { cmd: "packs", desc: "List packs; --add=kind:name --body=… | --remove=kind:name" },
    { cmd: "ui | desktop", desc: "Open the command deck (/ui)" },
    { cmd: "uninstall", desc: "uninstall.sh [--dir PATH] [--yes] [--keep-overlay]" },
  ], [{ header: "Command", key: "cmd", width: 13 }, { header: "Description", key: "desc" }]);
  ui.heading("Options");
  ui.table([
    { k: "--port N", v: "Override the port for this process (also PORT=)" },
    { k: "--host H", v: "Override the bind host (also HOST=)" },
    { k: "--json", v: "Machine-readable JSON (these commands: status, version, doctor, packs, clients, config)" },
    { k: "--output F", v: "table | json | jsonl | csv" },
    { k: "--no-color", v: "Disable ANSI colours (also NO_COLOR=1)" },
    { k: "-h, --help", v: "Show this help" },
  ], [{ header: "Flag", key: "k", width: 20 }, { header: "Meaning", key: "v" }]);
  ui.heading("Examples");
  ui.hint("skeinlet start --port 9999");
  ui.hint("skeinlet doctor --json");
  ui.hint("skeinlet packs --add=skill:release-checklist --body='---\\nname: release-checklist\\n---'");
  console.log();
}

const o = parse(process.argv);
if (o.kv.port) process.env.PORT = String(o.kv.port);
if (o.kv.host) process.env.HOST = String(o.kv.host);

try {
  switch (o.cmd) {
    case "start": await start(); break;
    case "stop": await stop(); break;
    case "restart": await stop(); await start(false); break;
    case "status": await status(o); break;
    case "logs": logs(); break;
    case "doctor": await doctor(o); break;
    case "update": await update(); break;
    case "version": version(o); break;
    case "clients": clients(o); break;
    case "config": configCmd(o); break;
    case "packs": await packsCmd(o); break;
    case "uninstall": uninstall(o); break;
    case "ui":
    case "desktop": desktop(); break;
    default: usage();
  }
} catch (e) {
  ui.bad(e.message);
  process.exit(1);
}
