#!/usr/bin/env node
/**
 * benchmarks/run.mjs — measurable harness benchmark (original, stdlib only).
 *
 * Spawns an isolated server, then measures:
 *   1. Routing accuracy on a labeled query set (expected mode vs route_user_query).
 *   2. Token savings: full-catalog context vs a token-budgeted compress_context index,
 *      and per-task "load recommended packs fully" vs compressed.
 *
 * Token estimate = ceil(chars / 4) (standard rough approximation).
 * Exit code 1 if routing accuracy < ACC_THRESHOLD.
 */
import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PORT = Number(process.env.BENCH_PORT || 19021);
const HOST = "127.0.0.1";
const ACC_THRESHOLD = 0.8;
const est = (s) => Math.ceil(String(s || "").length / 4);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const state = "/tmp/as-bench-state", overlay = "/tmp/as-bench-overlay";
for (const d of [state, overlay]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }

const server = spawn(process.execPath, ["server.mjs"], {
  cwd: ROOT,
  env: { ...process.env, TRANSPORT: "http", PORT: String(PORT), HOST,
    CATALOG_DIR: path.join(ROOT, "catalog"), STATE_DIR: state, OVERLAY_DIR: overlay,
    SKEINLET_TOKEN: "" },
  stdio: ["ignore", "ignore", "inherit"],
});

function req(method, p, body, headers) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const r = http.request({ host: HOST, port: PORT, path: p, method,
      headers: { ...(data ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data) } : {}), ...(headers || {}) } },
      (res) => { const c = []; res.on("data", (x) => c.push(x)); res.on("end", () => {
        const t = Buffer.concat(c).toString(); let j = null; try { j = JSON.parse(t); } catch {}
        resolve({ status: res.statusCode, json: j, text: t });
      }); });
    r.on("error", reject); if (data) r.write(data); r.end();
  });
}
async function health() { try { const h = await req("GET", "/health"); return h.json && h.json.status === "ok"; } catch { return false; } }
async function getJson(p) { const r = await req("GET", p); return r.json; }
async function tool(name, args) {
  const r = await req("POST", "/mcp", { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args || {} } });
  return r.json && r.json.result ? r.json.result : { content: [] };
}
function textOf(result) { return result.content && result.content[0] ? result.content[0].text : ""; }
function parse(result) { try { return JSON.parse(textOf(result)); } catch { return null; } }

const LABELS = [
  ["fix the login crash", "FIX"],
  ["the app crashes when I click submit", "FIX"],
  ["debug why checkout fails", "FIX"],
  ["there is a regression in the payments flow", "FIX"],
  ["fix the broken image upload", "FIX"],
  ["review this pull request", "VERIFY"],
  ["verify the deployment works", "VERIFY"],
  ["audit the code for security issues", "VERIFY"],
  ["run the tests and check coverage", "VERIFY"],
  ["lint and validate the schema", "VERIFY"],
  ["build a settings page with dark mode", "PIPELINE"],
  ["implement OAuth login", "PIPELINE"],
  ["add pagination to the users endpoint", "PIPELINE"],
  ["create a REST API for orders", "PIPELINE"],
  ["refactor the auth module", "PIPELINE"],
  ["write documentation for the API", "PIPELINE"],
  ["migrate the database to Postgres", "PIPELINE"],
  ["improve the harness from the traces", "PIPELINE"],
  ["evolve the routing based on telemetry", "PIPELINE"],
  ["optimize the harness cost", "PIPELINE"],
  ["make the dashboard look better", "PIPELINE"],
  ["what is the capital of France", "SOLO"],
  ["who wrote the Go programming language", "SOLO"],
  ["explain how the TCP handshake works", "SOLO"],
  ["what does HTTP 404 mean", "SOLO"],
  ["summarize this paragraph", "SOLO"],
];

const TASK_QUERIES = [
  "build a settings page with dark mode and tests",
  "fix the crash when submitting the login form",
  "review the payments PR and verify no regressions",
];

(async () => {
  let up = false;
  for (let i = 0; i < 80; i++) { if (await health()) { up = true; break; } await sleep(100); }
  if (!up) { console.error("benchmark: server failed to start"); server.kill("SIGTERM"); process.exit(2); }

  const packs = (await getJson("/api/packs"))?.packs || [];

  // Full catalog token cost (all bodies)
  let fullTokens = 0, bodyCount = 0;
  const bodyTokens = new Map();
  for (const p of packs) {
    const d = await getJson("/api/pack?kind=" + encodeURIComponent(p.kind) + "&name=" + encodeURIComponent(p.name));
    const tok = est(d && d.body ? d.body : "");
    bodyTokens.set(p.kind + ":" + p.name, tok);
    fullTokens += tok; bodyCount++;
  }

  // Routing accuracy
  let correct = 0;
  const misses = [];
  for (const [q, expect] of LABELS) {
    const d = parse(await tool("route_user_query", { query: q }));
    const got = d && d.mode;
    if (got === expect) correct++; else misses.push({ q, expect, got });
  }
  const accuracy = correct / LABELS.length;

  // Token savings: compressed index at default budget vs full catalog
  const comp = parse(await tool("compress_context", { query: "build and verify a feature" }));
  const compTokens = comp && comp.est_tokens ? comp.est_tokens : est(textOf(await tool("compress_context", { query: "x" })));
  const catalogReduction = fullTokens ? (1 - compTokens / fullTokens) : 0;

  // Per task: recommended packs loaded fully vs compressed index
  const perTask = [];
  for (const q of TASK_QUERIES) {
    const ao = parse(await tool("auto_orchestrate", { query: q }));
    const names = new Set();
    if (ao && ao.agents) for (const a of ao.agents) names.add("agent:" + a);
    if (ao && ao.required_skills) for (const s of ao.required_skills) names.add("skill:" + s);
    let sel = 0;
    for (const key of names) sel += bodyTokens.get(key) || 0;
    const c = parse(await tool("compress_context", { query: q }));
    const ct = c && c.est_tokens ? c.est_tokens : 0;
    perTask.push({ query: q, selectedFull: sel, compressed: ct, reduction: sel ? (1 - ct / sel) : 0 });
  }
  const avgTaskReduction = perTask.length ? perTask.reduce((a, x) => a + x.reduction, 0) / perTask.length : 0;

  // Report
  console.log("\n=== skeinlet harness benchmark ===\n");
  console.log(`Catalog: ${bodyCount} packs, ${fullTokens.toLocaleString()} tokens of full bodies`);
  console.log(`Compressed index (budget ${comp ? comp.budget_tokens : "?"}): ${compTokens.toLocaleString()} tokens  ->  ${(catalogReduction * 100).toFixed(1)}% smaller than full catalog\n`);
  console.log(`Routing accuracy: ${correct}/${LABELS.length} = ${(accuracy * 100).toFixed(1)}%  (threshold ${(ACC_THRESHOLD * 100).toFixed(0)}%)`);
  if (misses.length) { console.log("  misses:"); for (const m of misses) console.log(`    "${m.q}" -> got ${m.got}, expected ${m.expect}`); }
  console.log("\nPer-task: recommended packs loaded fully  vs  compressed index");
  for (const t of perTask) console.log(`  ${(t.reduction * 100).toFixed(1).padStart(5)}% smaller  (${String(t.selectedFull).padStart(4)} -> ${String(t.compressed).padStart(3)} tok)  "${t.query}"`);
  console.log(`\nAverage per-task reduction: ${(avgTaskReduction * 100).toFixed(1)}%`);
  console.log("\nJSON:", JSON.stringify({ packs: bodyCount, fullTokens, indexTokens: compTokens, catalogReduction, accuracy, avgTaskReduction, misses }));

  server.kill("SIGTERM");
  await sleep(150);
  try { fs.rmSync(state, { recursive: true, force: true }); fs.rmSync(overlay, { recursive: true, force: true }); } catch {}
  process.exit(accuracy >= ACC_THRESHOLD ? 0 : 1);
})().catch((e) => { console.error("benchmark error:", e); try { server.kill("SIGTERM"); } catch {} process.exit(2); });
