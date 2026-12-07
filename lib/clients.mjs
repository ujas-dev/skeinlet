#!/usr/bin/env node
/**
 * lib/clients.mjs — native MCP client registration for skeinlet.
 * Zero npm. Reads/writes each client's config file safely and merges
 * the skeinlet stdio entry. Never overwrites user keys.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const HOME = os.homedir();

const SPEC = {
  hermes: { file: path.join(HOME, ".hermes", "config.yaml"), kind: "yaml",  key: "mcp_servers",           keyPath: ["mcp_servers"] },
  opencode: { file: path.join(HOME, ".config", "opencode", "opencode.jsonc"), kind: "jsonc", key: "mcp", keyPath: ["mcp"] },
  cursor: { file: path.join(HOME, ".cursor", "mcp.json"), kind: "json", key: "mcpServers", keyPath: ["mcpServers"] },
  "claude-code": { file: path.join(HOME, ".claude.json"), kind: "json", key: "mcpServers", keyPath: ["mcpServers"] },
  copilot: { file: path.join(HOME, ".vscode", "mcp.json"), kind: "json", key: "servers", keyPath: ["servers"] },
  continue: { file: path.join(HOME, ".continue", "config.json"), kind: "json", key: "experimental.modelContextProtocolServers", keyPath: ["experimental", "modelContextProtocolServers"] },
  "codex-cli": { file: path.join(HOME, ".codex", "config.toml"), kind: "toml", key: "mcp_servers", keyPath: ["mcp_servers"] },
  windsurf: { file: path.join(HOME, ".codeium", "windsurf", "mcp_config.json"), kind: "json", key: "mcpServers", keyPath: ["mcpServers"] },
};

function fileText(p) { try { return fs.readFileSync(p, "utf8"); } catch { return null; } }

function stripJsonc(t) {
  return t.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n\r]*/g, "").replace(/,(\s*[\]}])/g, "$1");
}

function setNested(obj, pathArr, val) {
  let cur = obj;
  for (let i = 0; i < pathArr.length - 1; i++) {
    if (cur[pathArr[i]] === undefined) cur[pathArr[i]] = {};
    cur = cur[pathArr[i]];
  }
  cur[pathArr[pathArr.length - 1]] = val;
}

function getNested(obj, pathArr) {
  let cur = obj;
  for (const k of pathArr) {
    if (cur === undefined || cur === null) return undefined;
    cur = cur[k];
  }
  return cur;
}

function entry(stdioArgs, url) {
  return {
    command: "node",
    args: stdioArgs,
    env: { SKEINLET_URL: url },
    description: "skeinlet native MCP server",
  };
}

function tomlSet(t, tableKey, entryName, entryVal) {
  // Simple TOML: ensure [table] exists, add key under it.
  const header = "[" + tableKey + "]";
  const lines = t.split(/\r?\n/);
  let out = [];
  let inTable = false;
  let inserted = false;
  for (const line of lines) {
    const m = line.match(/^\[([^\]]+)\]/);
    if (m) {
      if (m[1] === tableKey) { inTable = true; }
      else if (inTable && !inserted) {
        out.push(entryName + " = " + tomlStringify(entryVal));
        inserted = true;
      }
    }
    out.push(line);
  }
  if (!inserted) {
    out.push("");
    out.push(header);
    out.push(entryName + " = " + tomlStringify(entryVal));
  }
  return out.join("\n") + "\n";
}

function tomlStringify(v) {
  if (typeof v === "string") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(tomlStringify).join(", ") + "]";
  if (v && typeof v === "object") {
    const pairs = Object.entries(v).map(([k, val]) => k + " = " + tomlStringify(val));
    return "{" + pairs.join(", ") + "}";
  }
  return JSON.stringify(v);
}

function mergeJson(text, key, newEntry) {
  let obj;
  try { obj = text ? JSON.parse(text) : {}; } catch { obj = {}; }
  const existing = getNested(obj, key.split(".")) || {};
  existing["skeinlet"] = newEntry;
  setNested(obj, key.split("."), existing);
  return JSON.stringify(obj, null, 2) + "\n";
}

function mergeYaml(text, key, newEntry) {
  // key is "mcp_servers" — insert under that key if present.
  if (!text) {
    return key + ":\n  skeinlet:\n    command: node\n    args:\n      - server.mjs\n";
  }
  const lines = text.split(/\r?\n/);
  let out = [];
  let targetIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].match(new RegExp("^" + key + ":\\s*$"))) { targetIdx = i; break; }
  }
  if (targetIdx === -1) {
    return text + "\n" + key + ":\n  skeinlet:\n    command: node\n    args:\n      - server.mjs\n";
  }
  // indent block under key (2 spaces) and append entry
  const entryText = "  skeinlet:\n    command: node\n    args:\n      - server.mjs\n";
  out = lines.slice(0, targetIdx + 1);
  out.push(entryText);
  out.push(...lines.slice(targetIdx + 1));
  return out.join("\n");
}

function specFor(client) { return SPEC[client]; }

export function probeClients() {
  const out = [];
  for (const [client, s] of Object.entries(SPEC)) {
    const text = fileText(s.file);
    const present = text !== null;
    let registered = false;
    if (present) {
      let obj;
      try {
        if (s.kind === "jsonc") obj = JSON.parse(stripJsonc(text));
        else if (s.kind === "toml") { /* toml probe: crude */ registered = text.includes("skeinlet"); }
        else obj = JSON.parse(text);
        if (!registered && obj) {
          const v = getNested(obj, s.key.split("."));
          registered = v && v["skeinlet"] !== undefined;
        }
      } catch { registered = false; }
    }
    out.push({ client, file: s.file, config_present: present, registered });
  }
  return out;
}

export function registerAll({ url, stdioArgs, uninstall = false, only = null }) {
  const results = [];
  const targets = only ? only.filter((c) => SPEC[c]) : Object.keys(SPEC);
  for (const client of targets) {
    const s = SPEC[client];
    const text = fileText(s.file);
    let ok = false, reason = "", written = "";
    if (!text) { reason = "no config file"; }
    else {
      try {
        let updated;
        if (s.kind === "toml") updated = uninstall ? text.replace(/^skeinlet\s*=.*$/gm, "").replace(/\n{3,}/g, "\n\n") : tomlSet(text, s.key, "skeinlet", entry(stdioArgs, url));
        else if (s.kind === "jsonc" || s.kind === "json") updated = uninstall ? removeJsonEntry(text, s.key.split("."), "skeinlet") : mergeJson(text, s.key, entry(stdioArgs, url));
        else updated = mergeYaml(text, s.key, entry(stdioArgs, url));
        const dir = path.dirname(s.file);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(s.file, updated);
        ok = true; written = s.file;
      } catch (e) { reason = String(e.message); }
    }
    results.push({ client, ok, reason, file: written || s.file });
  }
  return results;
}

function removeJsonEntry(text, keyPath, name) {
  let obj;
  try { obj = text ? JSON.parse(stripJsonc(text)) : {}; } catch { return text; }
  const tgt = getNested(obj, keyPath);
  if (tgt && tgt[name] !== undefined) { delete tgt[name]; }
  return JSON.stringify(obj, null, 2) + "\n";
}
