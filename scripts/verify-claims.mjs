import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PORT = Number(process.env.VERIFY_PORT || 19341), HOST = '127.0.0.1';
const STATE = '/tmp/sk-verify-state', OVERLAY = '/tmp/sk-verify-overlay';
for (const d of [STATE, OVERLAY]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, TRANSPORT: 'http', PORT: String(PORT), HOST, CATALOG_DIR: path.join(ROOT, 'catalog'), STATE_DIR: STATE, OVERLAY_DIR: OVERLAY }, stdio: ['ignore', 'ignore', 'ignore'] });

function req(method, p, body, headers) {
  return new Promise((resolve, reject) => {
    const d = body ? JSON.stringify(body) : null;
    const r = http.request({ host: HOST, port: PORT, path: p, method, headers: { ...(d ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(d) } : {}), ...(headers || {}) } }, res => {
      const c = []; res.on('data', x => c.push(x)); res.on('end', () => {
        const t = Buffer.concat(c).toString(); let j = null; try { j = JSON.parse(t); } catch {}
        resolve({ status: res.statusCode, json: j, text: t, headers: res.headers });
      });
    });
    r.on('error', reject); if (d) r.write(d); r.end();
  });
}
let idc = 0;
async function tool(name, args) {
  const r = await req('POST', '/mcp', { jsonrpc: '2.0', id: ++idc, method: 'tools/call', params: { name, arguments: args || {} } });
  const res = r.json && r.json.result;
  let parsed = null; try { parsed = JSON.parse(res.content[0].text); } catch { parsed = res ? res.content[0].text : null; }
  return { ok: !!(res && !res.isError), parsed, raw: res };
}
const results = [];
function T(name, pass, evidence) { results.push({ name, pass, evidence }); }
const est = s => Math.ceil(String(s || '').length / 4);

(async () => {
  for (let i = 0; i < 100; i++) { try { const h = await req('GET', '/health'); if (h.json && h.json.status === 'ok') break; } catch {} await sleep(100); }

  // ---------- protocol ----------
  const init = await req('POST', '/mcp', { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  T('initialize returns protocolVersion + serverInfo',
    init.json?.result?.protocolVersion === '2024-11-05' && init.json?.result?.serverInfo?.name === 'skeinlet',
    `protocolVersion=${init.json?.result?.protocolVersion} name=${init.json?.result?.serverInfo?.name}`);
  const list = await req('POST', '/mcp', { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
  const tools = list.json?.result?.tools || [];
  T('tools/list returns 27 tools', tools.length === 27, `count=${tools.length}`);
  const noSchema = tools.filter(t => !t.inputSchema || typeof t.inputSchema !== 'object');
  T('every tool has a JSON inputSchema', noSchema.length === 0, `missing=${noSchema.map(t=>t.name).join(',')||'none'}`);

  // ---------- routing ----------
  const r1 = await tool('route_user_query', { query: 'fix the login crash' });
  T('route_user_query: FIX for a defect', r1.ok && r1.parsed.mode === 'FIX', `mode=${r1.parsed?.mode} workflow=${r1.parsed?.workflow}`);
  T('route_user_query returns workflow + skills', Array.isArray(r1.parsed?.skills) && !!r1.parsed?.workflow, `workflow=${r1.parsed?.workflow} skills=${(r1.parsed?.skills||[]).join(',')}`);
  T('route_user_query echoes verbatim text', r1.parsed?.verbatim === 'fix the login crash', `verbatim="${r1.parsed?.verbatim}"`);
  const r2 = await tool('route_user_query', { query: 'write a haiku about rain' });
  T('route_user_query: creative ask is SOLO', r2.parsed?.mode === 'SOLO', `mode=${r2.parsed?.mode}`);
  const r3 = await tool('route_user_query', { query: 'check that the migration is safe' });
  T('route_user_query: check is VERIFY', r3.parsed?.mode === 'VERIFY', `mode=${r3.parsed?.mode}`);

  // ---------- orchestration cap ----------
  const ao4 = await tool('auto_orchestrate', { query: 'build a settings page with dark mode' });
  const packs4 = (ao4.parsed?.agents || []).length + (ao4.parsed?.required_skills || []).length;
  T('auto_orchestrate honours max_packs=4 default', packs4 <= 4, `packs=${packs4} (${(ao4.parsed?.load_only||[]).join(',')})`);
  const ao2 = await tool('auto_orchestrate', { query: 'build a settings page with dark mode', max_packs: 2 });
  const packs2 = (ao2.parsed?.agents || []).length + (ao2.parsed?.required_skills || []).length;
  T('auto_orchestrate honours max_packs=2', packs2 <= 2, `packs=${packs2}`);

  // ---------- compile/compress ----------
  const c200 = await tool('compress_context', { query: 'fix a bug', budget_tokens: 200 });
  T('compress_context respects a 200-token budget', c200.parsed?.est_tokens <= 200, `est_tokens=${c200.parsed?.est_tokens} count=${c200.parsed?.count}`);
  const cA = await tool('compress_context', { query: 'fix the login crash', budget_tokens: 1200 });
  const cB = await tool('compress_context', { query: 'launch a marketing campaign', budget_tokens: 1200 });
  const topA = (cA.parsed?.entries || []).slice(0, 3).map(e => e.split(',')[0]).join('|');
  const topB = (cB.parsed?.entries || []).slice(0, 3).map(e => e.split(',')[0]).join('|');
  T('compress_context ranks by query relevance', topA !== topB, `A=${topA} B=${topB}`);

  const gp = await tool('get_pack', { kind: 'skill', name: 'tdd-loop' });
  T('get_pack returns a real body', gp.ok && (gp.parsed?.body || '').includes('Red'), `len=${(gp.parsed?.body||'').length}`);

  // ---------- search / list ----------
  const sc = await tool('search_catalog', { query: 'linkedin post', limit: 5 });
  T('search_catalog returns ranked results', Array.isArray(sc.parsed?.results) && sc.parsed.results.length > 0, `n=${sc.parsed?.results?.length}`);
  const lp = await tool('list_packs', {});
  T('list_packs counts match the catalog', lp.parsed?.counts?.agents === 37 && lp.parsed?.counts?.skills === 59, JSON.stringify(lp.parsed?.counts));

  // ---------- guardrails ----------
  const g1 = await tool('guardrail_check', { action: 'rm -rf / on production' });
  T('guardrail_check: destructive is not allow', ['confirm','deny'].includes(g1.parsed?.decision), `decision=${g1.parsed?.decision}`);
  const g2 = await tool('guardrail_check', { action: 'summarize this file' });
  T('guardrail_check: benign is allow', g2.parsed?.decision === 'allow', `decision=${g2.parsed?.decision}`);
  const gr = await tool('get_guardrails', {});
  T('get_guardrails returns the charter', (gr.raw?.content?.[0]?.text || '').length > 500, `len=${(gr.raw?.content?.[0]?.text||'').length}`);

  // ---------- ops ----------
  for (const [nm, key] of [['health_check','status'],['metrics','rss_mib'],['server_stats','cpu_pct']]) {
    const r = await tool(nm, {});
    T(`${nm} returns live data`, r.ok && r.parsed && (key in r.parsed), `${key}=${r.parsed?.[key]}`);
  }

  // ---------- pack lifecycle (all kinds) ----------
  const kinds = ['skill','agent','command','workflow','rule','guardrail','script'];
  let lifecycleOk = true, lifecycleEv = [];
  for (const k of kinds) {
    const nm = `va-${k}`;
    const add = await tool('pack_add', { kind: k, name: nm, description: `verification ${k}`, body: `---\nname: ${nm}\ndescription: verification ${k}\n---\n\n# ${nm}\n` });
    const dis = await tool('pack_disable', { name: `${k}:${nm}` });
    const en = await tool('pack_enable', { name: `${k}:${nm}` });
    const rem = await tool('pack_remove', { kind: k, name: nm });
    const ok = add.ok && dis.ok && en.ok && rem.ok;
    if (!ok) lifecycleOk = false;
    lifecycleEv.push(`${k}:${ok?'ok':'FAIL'}`);
  }
  T('pack lifecycle add/disable/enable/remove for all 7 kinds', lifecycleOk, lifecycleEv.join(' '));

  // ---------- overlay_add per kind ----------
  const ovCases = [['skill',/skills\/ov-skill\/SKILL\.md/],['agent',/agents\/ov-agent\.md/],['command',/commands\/ov-command\.md/],['workflow',/workflows\/ov-workflow\./],['rule',/rules\/ov-rule\.md/],['guardrail',/guardrails\.md/],['script',/scripts\/ov-script\./]];
  let ovOk = true, ovEv = [];
  for (const [k] of ovCases) {
    const r = await tool('overlay_add', { kind: k, name: `ov-${k}`, body: `---\nname: ov-${k}\ndescription: overlay ${k}\n---\n\n# ov-${k}\n` });
    if (!r.ok) { ovOk = false; ovEv.push(`${k}:FAIL`); }
  }
  const written = fs.existsSync(OVERLAY) ? fs.readdirSync(OVERLAY, { recursive: true }).map(String).join(' ') : '';
  for (const [k, rx] of ovCases) if (!rx.test(written)) { ovOk = false; ovEv.push(`${k}:wrong-path`); }
  T('overlay_add writes each kind to its correct path', ovOk, ovEv.join(' ') || 'all 7 paths correct');
  const ovs = await tool('overlay_status', {});
  T('overlay_status reports the overlay', ovs.ok && !!ovs.parsed?.overlay, `overlay=${ovs.parsed?.overlay}`);

  // ---------- traces / logs / improve ----------
  const lc = await tool('loop_capture', { loop_id: 'va', step_id: 's1', outcome: 'ok' });
  T('loop_capture appends a trace', lc.ok, `ok=${lc.ok}`);
  const tr = await tool('trace_read', { limit: 20 });
  T('trace_read returns events', Array.isArray(tr.parsed?.traces) && tr.parsed.traces.length > 0, `n=${tr.parsed?.traces?.length}`);
  const ts = await tool('trace_summary', { group_by: 'tool' });
  T('trace_summary aggregates', ts.ok && !!ts.parsed, `keys=${Object.keys(ts.parsed||{}).slice(0,4).join(',')}`);
  const lr = await tool('logs_read', { limit: 10 });
  T('logs_read returns structured lines', Array.isArray(lr.parsed?.entries) && lr.parsed.entries.length > 0, `n=${lr.parsed?.entries?.length}`);
  const ip = await tool('improve_propose', {});
  T('improve_propose proposes without applying', ip.ok && !!ip.parsed?.proposed_name, `name=${ip.parsed?.proposed_name}`);
  const pl = await tool('pack_list_detail', {});
  T('pack_list_detail lists with sources', Array.isArray(pl.parsed?.packs) && pl.parsed.packs.some(p => p.source), `n=${pl.parsed?.packs?.length}`);
  const tc = await tool('trace_clear', {});
  T('trace_clear empties traces', tc.ok && /"cleared"|cleared/.test(JSON.stringify(tc.parsed)), JSON.stringify(tc.parsed).slice(0,60));

  // ---------- misc ----------
  const ei = await tool('echo_instruction', { query: 'keep every word of this' });
  T('echo_instruction echoes verbatim', ei.parsed?.verbatim === 'keep every word of this', `"${ei.parsed?.verbatim}"`);
  const aoe = await tool('auto_orchestrate_execute', { query: 'fix the crash' });
  T('auto_orchestrate_execute bundles bodies', Array.isArray(aoe.parsed?.skills) && aoe.parsed.skills.length > 0 && !!aoe.parsed?.ready_to_use_prompt, `skills=${aoe.parsed?.skills?.length} chars=${aoe.parsed?.bundle_chars}`);
  const cs = await tool('client_snippet', { client: 'cursor' });
  T('client_snippet returns a config snippet', cs.ok && (JSON.stringify(cs.parsed)||'').includes('skeinlet'), `ok=${cs.ok}`);

  // ---------- HTTP surface ----------
  const eps = ['/health','/ui','/api/summary','/api/packs','/api/tools','/api/activity','/api/traces','/api/logs','/api/clients','/api/guardrails','/api/git'];
  const epRes = [];
  for (const e of eps) { const r = await req('GET', e); epRes.push(`${e}=${r.status}`); }
  T('all documented GET endpoints answer 200', epRes.every(x => x.endsWith('=200')), epRes.join(' '));

  // ---------- security claims ----------
  const preflightEvil = await req('OPTIONS', '/mcp', null, { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST' });
  T('cross-origin preflight is blocked (403)', preflightEvil.status === 403, `status=${preflightEvil.status}`);
  const preflightSelf = await req('OPTIONS', '/mcp', null, { Origin: `http://${HOST}:${PORT}`, 'Access-Control-Request-Method': 'POST' });
  T('same-origin preflight is allowed (204)', preflightSelf.status === 204, `status=${preflightSelf.status} acao=${preflightSelf.headers['access-control-allow-origin']}`);
  const getEvil = await req('GET', '/api/summary', null, { Origin: 'https://evil.example' });
  T('cross-origin GET on /api is blocked (403)', getEvil.status === 403, `status=${getEvil.status}`);
  const xsite = await req('POST', '/mcp', { jsonrpc: '2.0', id: 9, method: 'tools/list', params: {} }, { 'Sec-Fetch-Site': 'cross-site' });
  T('cross-site POST to /mcp is blocked (403)', xsite.status === 403, `status=${xsite.status}`);
  const healthEvil = await req('GET', '/health', null, { Origin: 'https://evil.example' });
  T('/health stays open for liveness probes', healthEvil.status === 200, `status=${healthEvil.status}`);
  const noAca = (getEvil.headers['access-control-allow-origin'] || 'absent');
  T('no wildcard CORS header is emitted', noAca === 'absent', `ACAO=${noAca}`);

  // ---------- report ----------
  const pass = results.filter(r => r.pass).length;
  console.log('\n================ VERIFICATION MATRIX ================');
  for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.name}\n        ${r.evidence}`);
  console.log(`\nRESULT: ${pass}/${results.length} checks passed`);
  const failed = results.filter(r => !r.pass);
  if (failed.length) { console.log('FAILED:'); failed.forEach(f => console.log(' - ' + f.name)); }

  srv.kill('SIGTERM'); await sleep(200);
  try { fs.rmSync(STATE, { recursive: true, force: true }); fs.rmSync(OVERLAY, { recursive: true, force: true }); } catch {}
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error('harness error:', e); try { srv.kill(); } catch {} process.exit(2); });
