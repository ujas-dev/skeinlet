#!/usr/bin/env node
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const port = 17666;
const child = spawn(process.execPath, [path.join(root, "server.mjs")], {
  env: {
    ...process.env,
    TRANSPORT: "http",
    PORT: String(port),
    HOST: "127.0.0.1",
    CATALOG_DIR: path.join(root, "catalog"),
    STATE_DIR: "/tmp/skeinlet-test-state",
    OVERLAY_DIR: "/tmp/skeinlet-test-overlay",
    SKEINLET_BODY_TIMEOUT_MS: "600",
    SKEINLET_CATALOG_TTL_MS: "0",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
function post(body) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, path: "/mcp", method: "POST", headers: { "Content-Type": "application/json" } }, (res) => {
      const c = []; res.on("data", (x) => c.push(x)); res.on("end", () => resolve(JSON.parse(Buffer.concat(c).toString())));
    });
    req.on("error", reject);
    req.write(JSON.stringify(body));
    req.end();
  });
}
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
// Raw request helper for status codes and CORS headers.
function raw(method, p, body, headers) {
  return new Promise((resolve, reject) => {
    const d = body ? JSON.stringify(body) : null;
    const req = http.request({ host: "127.0.0.1", port, path: p, method,
      headers: { ...(d ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(d) } : {}), ...(headers || {}) } },
      (res) => { const c = []; res.on("data", (x) => c.push(x)); res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, text: Buffer.concat(c).toString() })); });
    req.on("error", reject); if (d) req.write(d); req.end();
  });
}
try {
  let ok = false;
  for (let i = 0; i < 40; i++) {
    try {
      const h = await new Promise((resolve, reject) => {
        http.get({ host: "127.0.0.1", port, path: "/health", timeout: 400 }, (res) => {
          const c = []; res.on("data", (x) => c.push(x)); res.on("end", () => resolve(JSON.parse(Buffer.concat(c))));
        }).on("error", reject);
      });
      if (h.status === "ok") { ok = true; break; }
    } catch { await sleep(50); }
  }
  assert.equal(ok, true, "health");
  const init = await post({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
  assert.equal(init.result.serverInfo.name, "skeinlet");
  const list = await post({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
  assert.ok(list.result.tools.length >= 15);
  const route = await post({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "route_user_query", arguments: { query: "please implement a login form and also keep the existing logout button" } } });
  const txt = route.result.content[0].text;
  assert.match(txt, /logout button/);
  assert.match(txt, /PIPELINE|FIX|VERIFY|SOLO/);
  const packs = await post({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "list_packs", arguments: {} } });
  const p = JSON.parse(packs.result.content[0].text);
  assert.ok(p.counts.skills >= 16);
  assert.ok(p.counts.agents >= 12);
  const add = await post({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "overlay_add", arguments: { kind: "skill", name: "my-extra", body: "---\nname: my-extra\ndescription: user pack\n---\n\n# extra\n" } } });
  assert.match(add.result.content[0].text, /written/);
  const packs2 = await post({ jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "list_packs", arguments: {} } });
  assert.match(packs2.result.content[0].text, /my-extra/);
  // pack_add a new skill into overlay
  const packAdd = await post({ jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "pack_add", arguments: { kind: "skill", name: "test-pack-skill", description: "a test skill", body: "---\nname: test-pack-skill\ndescription: a test skill\n---\n\n# test skill\n" } } });
  assert.match(packAdd.result.content[0].text, /written/);
  const packs3 = await post({ jsonrpc: "2.0", id: 8, method: "tools/call", params: { name: "list_packs", arguments: {} } });
  assert.match(packs3.result.content[0].text, /test-pack-skill/);
  // pack_disable the skill pack
  const dis = await post({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "pack_disable", arguments: { name: "skill:test-pack-skill" } } });
  assert.match(dis.result.content[0].text, /test-pack-skill/);
  const packs4 = await post({ jsonrpc: "2.0", id: 10, method: "tools/call", params: { name: "list_packs", arguments: {} } });
  assert.ok(!packs4.result.content[0].text.includes("test-pack-skill"), "disabled pack should be hidden from list_packs");
  // pack_enable it back -> disabled set becomes empty
  const en = await post({ jsonrpc: "2.0", id: 11, method: "tools/call", params: { name: "pack_enable", arguments: { name: "skill:test-pack-skill" } } });
  assert.match(en.result.content[0].text, /"disabled": \[\]/);
  const packs5 = await post({ jsonrpc: "2.0", id: 12, method: "tools/call", params: { name: "list_packs", arguments: {} } });
  assert.match(packs5.result.content[0].text, /test-pack-skill/, "re-enabled pack should reappear in list_packs");
  // pack_remove the skill pack
  const rem = await post({ jsonrpc: "2.0", id: 13, method: "tools/call", params: { name: "pack_remove", arguments: { kind: "skill", name: "test-pack-skill" } } });
  assert.match(rem.result.content[0].text, /"removed":\s*1/);
  const packs6 = await post({ jsonrpc: "2.0", id: 14, method: "tools/call", params: { name: "list_packs", arguments: {} } });
  assert.ok(!packs6.result.content[0].text.includes("test-pack-skill"), "removed pack should be gone from list_packs");
  // The CLI banner advertises a tool count; it must match the live list.
  const { TOOL_COUNT } = await import("./lib/ui.mjs");
  assert.equal(TOOL_COUNT, list.result.tools.length, "banner TOOL_COUNT must equal tools/list length");
  // auto_orchestrate must never suggest more packs than max_packs.
  for (const cap of [1, 2, 4]) {
    const ao = await post({ jsonrpc: "2.0", id: 100 + cap, method: "tools/call", params: { name: "auto_orchestrate", arguments: { query: "build a settings page with dark mode", max_packs: cap } } });
    const plan = JSON.parse(ao.result.content[0].text);
    const n = (plan.agents || []).length + (plan.required_skills || []).length;
    assert.ok(n <= cap, `auto_orchestrate returned ${n} packs for max_packs=${cap}`);
  }
  // Security: a foreign origin must not reach /api, and must get no CORS header.
  const evil = await raw("GET", "/api/summary", null, { Origin: "https://evil.example" });
  assert.equal(evil.status, 403, "cross-origin GET on /api must be blocked");
  assert.equal(evil.headers["access-control-allow-origin"], undefined, "no ACAO for a foreign origin");
  const evilPre = await raw("OPTIONS", "/mcp", null, { Origin: "https://evil.example", "Access-Control-Request-Method": "POST" });
  assert.equal(evilPre.status, 403, "cross-origin preflight must be blocked");
  const selfPre = await raw("OPTIONS", "/mcp", null, { Origin: `http://127.0.0.1:${port}`, "Access-Control-Request-Method": "POST" });
  assert.equal(selfPre.status, 204, "same-origin preflight must be allowed");
  assert.equal(selfPre.headers["access-control-allow-origin"], `http://127.0.0.1:${port}`, "same-origin ACAO must echo the origin");
  const healthEvil = await raw("GET", "/health", null, { Origin: "https://evil.example" });
  assert.equal(healthEvil.status, 200, "health stays open for liveness probes");
  const xsite = await raw("POST", "/mcp", { jsonrpc: "2.0", id: 200, method: "tools/list", params: {} }, { "Sec-Fetch-Site": "cross-site" });
  assert.equal(xsite.status, 403, "cross-site POST must be blocked");

  // Numeric arguments: a supplied but invalid value must error, never silently
  // fall back to the default. Clamped values must stay inside their bounds.
  const badNum = await post({ jsonrpc: "2.0", id: 300, method: "tools/call", params: { name: "auto_orchestrate", arguments: { query: "build x", max_packs: "abc" } } });
  assert.equal(badNum.result.isError, true, "non-numeric max_packs must be an error");
  assert.match(badNum.result.content[0].text, /must be a number/, "the error must name the argument");
  const clamp = await post({ jsonrpc: "2.0", id: 301, method: "tools/call", params: { name: "auto_orchestrate", arguments: { query: "build x", max_packs: 9999 } } });
  const clamped = JSON.parse(clamp.result.content[0].text);
  assert.equal(clamped.max_packs, 12, "max_packs above the cap must clamp to 12");

  // Pack names become paths, so traversal and separators are rejected outright.
  for (const bad of ["../evil", "../../x", "/abs", "..evil", "a/b", ""]) {
    const r = await post({ jsonrpc: "2.0", id: 310, method: "tools/call", params: { name: "pack_add", arguments: { kind: "skill", name: bad, body: "x" } } });
    assert.equal(r.result.isError, true, `pack_add must reject the name ${JSON.stringify(bad)}`);
  }
  const okName = await post({ jsonrpc: "2.0", id: 311, method: "tools/call", params: { name: "pack_add", arguments: { kind: "skill", name: "good-name_1.2", body: "---\nname: good-name\n---\nx" } } });
  assert.equal(okName.result.isError, false, "a normal pack name must still work");

  // JSON-RPC error codes: malformed requests are protocol errors, not tool results.
  const noName = await post({ jsonrpc: "2.0", id: 320, method: "tools/call", params: {} });
  assert.equal(noName.error && noName.error.code, -32602, "tools/call without a name must be -32602");
  const noMethod = await post({ jsonrpc: "2.0", id: 321 });
  assert.equal(noMethod.error && noMethod.error.code, -32600, "a body with no method must be -32600");
  const badMethod = await post({ jsonrpc: "2.0", id: 322, method: "nope/nope" });
  assert.equal(badMethod.error && badMethod.error.code, -32601, "an unknown method must be -32601");
  const unknownTool = await post({ jsonrpc: "2.0", id: 323, method: "tools/call", params: { name: "no_such_tool", arguments: {} } });
  assert.equal(unknownTool.error && unknownTool.error.code, -32602, "an unknown tool must be -32602");

  // /api/action must reject malformed bodies instead of hanging.
  const badBody = await raw("POST", "/api/action", "not json");
  assert.equal(badBody.status, 400, "/api/action with invalid JSON must be 400");
  const arrBody = await raw("POST", "/api/action", "[]");
  assert.equal(arrBody.status, 400, "/api/action with a JSON array must be 400");
  const noAction = await raw("POST", "/api/action", "{}");
  assert.equal(noAction.status, 400, "/api/action without an action must be 400");
  // A client that declares a body and never sends it must not hold the socket open.
  const liar = await raw("POST", "/api/action", null, { "Content-Type": "application/json", "Content-Length": "9" });
  assert.equal(liar.status, 408, "an under-sent body must time out with 408, not hang");
  // The same guard must exist on the other POST routes.
  for (const route of ["/ui/pack", "/clients/register"]) {
    const r = await raw("POST", route, "{oops");
    assert.equal(r.status, 400, `${route} must answer 400 on bad JSON`);
  }

  // A client that vanishes mid-body must not take the process down.
  const net = await import("node:net");
  await new Promise((resolve) => {
    const s = net.connect(port, "127.0.0.1", () => {
      s.write("POST /api/action HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: 500\r\n\r\n{\"action\":");
      setTimeout(() => { s.destroy(); resolve(); }, 30);
    });
    s.on("error", () => resolve());
  });


  // ---- performance suite: a second server with the default catalog cache ----
  {
    const p2 = 17667;
    const perfChild = spawn(process.execPath, [path.join(root, "server.mjs")], {
      env: { ...process.env, TRANSPORT: "http", PORT: String(p2), HOST: "127.0.0.1",
        CATALOG_DIR: path.join(root, "catalog"),
        STATE_DIR: "/tmp/skeinlet-perf-state", OVERLAY_DIR: "/tmp/skeinlet-perf-overlay" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const pget = (pp) => new Promise((res, rej) => {
      const r = http.request({ host: "127.0.0.1", port: p2, path: pp, method: "GET", timeout: 15000 }, (x) => {
        const c = []; x.on("data", (d) => c.push(d)); x.on("end", () => res({ status: x.statusCode, text: Buffer.concat(c).toString() }));
      });
      r.on("timeout", () => r.destroy(new Error("timeout"))); r.on("error", rej); r.end();
    });
    try {
      let up = false;
      for (let i = 0; i < 60; i++) { try { const h = await pget("/health"); if (h.status === 200) { up = true; break; } } catch {} await sleep(100); }
      assert.equal(up, true, "perf server must start");
      await pget("/api/summary"); // warm the cache
      const t0 = Date.now(); await pget("/api/summary"); const warmMs = Date.now() - t0;
      assert.ok(warmMs < 250, `warm /api/summary should be fast, took ${warmMs}ms`);
      const burst = await Promise.all(Array.from({ length: 40 }, () => pget("/api/summary")));
      assert.equal(burst.filter((r) => r.status === 200).length, 40, "40 concurrent requests must all succeed");
    } finally {
      perfChild.kill("SIGTERM");
    }
  }

  console.log("skeinlet tests passed", list.result.tools.length, "tools");
} finally {
  child.kill("SIGTERM");
}
