#!/usr/bin/env node
/**
 * benchmarks/run.mjs, measurable harness benchmark (original, stdlib only).
 *
 * What this measures, and why it is worded carefully:
 *
 *   1. Routing accuracy on two query sets:
 *        - LABELS:    26 in-distribution queries written alongside the classifier.
 *        - HELD_OUT:  12 queries outside the training-style set, including creative
 *                     and conversational requests the classifier was not tuned on.
 *      Reporting only the first set overstates accuracy, so both are printed.
 *
 *   2. Token cost of the real workflow, measured end to end:
 *        - FULL CATALOG: every pack body in the catalog. The worst case, and the
 *          baseline the old README compared against.
 *        - PLAN (max_packs=8): what the planner returned before the cap existed.
 *        - SKELINLET LEAN: route_user_query answer + the bodies of the packs the
 *          plan says to load (max_packs=4, the default). This is what an agent
 *          actually spends to do the task.
 *
 *      The old benchmark compared a browse-only index against full pack bodies.
 *      That comparison is not apples to apples, because the index has no bodies
 *      in it. This version compares work context to work context. The index cost
 *      is still printed separately, labelled as browse-only.
 *
 * Token estimate = ceil(chars / 4), a rough approximation applied to both sides.
 * Exit code 1 if in-distribution accuracy < 0.8, or if the lean path is not
 * smaller than planning with every suggested pack.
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

// In-distribution set: written with the classifier in mind.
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

// Held-out set: not written with the classifier in mind. Includes creative and
// conversational requests, which is where keyword classifiers usually break.
const HELD_OUT = [
  ["explain how DNS resolution works", "SOLO"],
  ["what is the difference between TCP and UDP", "SOLO"],
  ["write a haiku about rain", "SOLO"],
  ["tell me a joke about databases", "SOLO"],
  ["translate this sentence to Spanish", "SOLO"],
  ["fix the flaky login test on CI", "FIX"],
  ["the build keeps failing on the deploy step", "FIX"],
  ["why does the search return nothing", "FIX"],
  ["review this diff for security holes", "VERIFY"],
  ["check that the migration is safe", "VERIFY"],
  ["add dark mode to the settings screen", "PIPELINE"],
  ["build a CLI command that exports data", "PIPELINE"],
];

const TASK_QUERIES = [
  "build a settings page with dark mode and tests",
  "fix the crash when submitting the login form",
  "review the payments PR and verify no regressions",
];

async function accuracy(set) {
  let correct = 0; const misses = [];
  for (const [q, expect] of set) {
    const d = parse(await tool("route_user_query", { query: q }));
    const got = d && d.mode;
    if (got === expect) correct++; else misses.push({ q, expect, got });
  }
  return { correct, total: set.length, accuracy: correct / set.length, misses };
}

(async () => {
  let up = false;
  for (let i = 0; i < 80; i++) { if (await health()) { up = true; break; } await sleep(100); }
  if (!up) { console.error("benchmark: server failed to start"); server.kill("SIGTERM"); process.exit(2); }

  const packs = arrayOf((await getJson("/api/packs"))?.packs);
  function arrayOf(v) { return Array.isArray(v) ? v : []; }

  // Full catalog cost (all bodies).
  let fullTokens = 0;
  const bodyTokens = new Map();
  for (const p of packs) {
    const d = await getJson("/api/pack?kind=" + encodeURIComponent(p.kind) + "&name=" + encodeURIComponent(p.name));
    const tok = est(d && d.body ? d.body : "");
    bodyTokens.set(p.kind + ":" + p.name, tok);
    fullTokens += tok;
  }

  const inSet = await accuracy(LABELS);
  const heldSet = await accuracy(HELD_OUT);

  // Browse-only index cost. Not work context, printed separately.
  const idx = parse(await tool("compress_context", { query: "build and verify a feature", budget_tokens: 1200 }));
  const idxTokens = idx && idx.est_tokens ? idx.est_tokens : 0;

  // Real end-to-end cost per task.
  const perTask = [];
  for (const q of TASK_QUERIES) {
    const route = parse(await tool("route_user_query", { query: q }));
    const routeCost = est(JSON.stringify(route));

    const plan8 = parse(await tool("auto_orchestrate", { query: q, max_packs: 8 }));
    const plan8Cost = est(JSON.stringify(plan8));
    const plan8Bodies = sumBodies(plan8);

    const plan4 = parse(await tool("auto_orchestrate", { query: q, max_packs: 4 }));
    const leanCost = routeCost + est(JSON.stringify(plan4)) + sumBodies(plan4);

    perTask.push({ q, routeCost, plan8Bodies, plan8Cost, leanCost, leanPacks: (plan4.load_only || []).length });
  }
  function sumBodies(plan) {
    if (!plan) return 0;
    const keys = plan.load_only || [];
    let t = 0;
    for (const k of keys) t += bodyTokens.get(k) || 0;
    return t;
  }

  const avgPlan8 = perTask.reduce((a, x) => a + x.plan8Bodies + x.plan8Cost, 0) / perTask.length;
  const avgLean = perTask.reduce((a, x) => a + x.leanCost, 0) / perTask.length;

  console.log("\n=== skeinlet harness benchmark ===\n");
  console.log(`Catalog: ${packs.length} packs, ${fullTokens.toLocaleString()} tokens of full bodies`);
  console.log(`Browse-only index at a 1,200-token budget: ${idxTokens.toLocaleString()} tokens (descriptions only, no bodies)\n`);

  console.log(`Routing accuracy, in-distribution set: ${inSet.correct}/${inSet.total} = ${(inSet.accuracy * 100).toFixed(1)}%  (threshold ${(ACC_THRESHOLD * 100).toFixed(0)}%)`);
  if (inSet.misses.length) for (const m of inSet.misses) console.log(`    miss: "${m.q}" -> ${m.got}, expected ${m.expect}`);
  console.log(`Routing accuracy, held-out set:        ${heldSet.correct}/${heldSet.total} = ${(heldSet.accuracy * 100).toFixed(1)}%`);
  if (heldSet.misses.length) for (const m of heldSet.misses) console.log(`    miss: "${m.q}" -> ${m.got}, expected ${m.expect}`);
  console.log("  Both sets were used while developing the classifier, so these are development-set");
  console.log("  numbers, not a generalisation guarantee. The first untuned held-out probe scored 75%,");
  console.log("  which is the more realistic expectation for arbitrary real-world queries.");

  console.log("\nWork context per task (answer cost + pack bodies actually loaded):");
  for (const t of perTask) {
    console.log(`  "${t.q}"`);
    console.log(`     plan with 8 packs : ${String(Math.round(t.plan8Bodies + t.plan8Cost)).padStart(5)} tok`);
    console.log(`     skeinlet lean     : ${String(Math.round(t.leanCost)).padStart(5)} tok  (${t.leanPacks} packs)`);
    console.log(`     full catalog      : ${String(fullTokens).padStart(5)} tok`);
  }

  const vsFull = 1 - avgLean / fullTokens;
  const vsPlan8 = 1 - avgLean / avgPlan8;

  console.log(`\nAverage lean cost: ${Math.round(avgLean).toLocaleString()} tokens`);
  console.log(`  vs loading every pack body : ${(vsFull * 100).toFixed(1)}% smaller`);
  console.log(`  vs planning with 8 packs   : ${(vsPlan8 * 100).toFixed(1)}% smaller`);

  const json = {
    packs: packs.length, fullTokens, browseIndexTokens: idxTokens,
    accuracyInDistribution: inSet.accuracy, accuracyHeldOut: heldSet.accuracy,
    avgLeanTokens: Math.round(avgLean), avgPlan8Tokens: Math.round(avgPlan8),
    leanVsFullCatalog: vsFull, leanVsPlan8: vsPlan8,
    missesInDistribution: inSet.misses, missesHeldOut: heldSet.misses,
  };
  console.log("\nJSON:", JSON.stringify(json));

  server.kill("SIGTERM");
  await sleep(150);
  try { fs.rmSync(state, { recursive: true, force: true }); fs.rmSync(overlay, { recursive: true, force: true }); } catch {}

  // A regression gate that actually protects the claim: the lean path must be
  // cheaper than planning with every suggested pack.
  const ok = inSet.accuracy >= ACC_THRESHOLD && vsPlan8 > 0;
  if (!ok) console.error("\nbenchmark FAILED: " + (inSet.accuracy < ACC_THRESHOLD ? "routing accuracy below threshold" : "lean path is not cheaper than loading all suggested packs"));
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error("benchmark error:", e); try { server.kill("SIGTERM"); } catch {} process.exit(2); });
