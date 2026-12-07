#!/usr/bin/env node
/** scan-secrets.mjs — scan tracked-ish files for common credential patterns (original, stdlib-only). */
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(process.argv[2] || ".");
const SKIP = new Set([".git", "node_modules", ".venv", "dist", "build", "vendor", ".runtime"]);
const PATTERNS = [
  [/AKIA[0-9A-Z]{16}/, "AWS access key id"],
  [/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/, "private key"],
  [/(api[_-]?key|secret|token|password)\s*[:=]\s*["'][^"']{12,}["']/i, "hardcoded credential"],
  [/ghp_[0-9A-Za-z]{36}/, "GitHub token"],
  [/xox[baprs]-[0-9A-Za-z-]{10,}/, "Slack token"],
];
let hits = 0, scanned = 0;
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (!/\.(m?js|ts|json|ya?ml|toml|md|sh|env|txt|py|html)$/.test(e.name) && !e.name.startsWith(".env")) continue;
    let text; try { text = fs.readFileSync(p, "utf8"); } catch { continue; }
    scanned++;
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i++) {
      for (const [re, label] of PATTERNS) {
        if (re.test(lines[i])) {
          const rel = path.relative(root, p);
          const masked = lines[i].replace(/(["'])[^"']{6,}(["'])/g, "$1***$2");
          console.log(`HIT ${rel}:${i + 1}  [${label}]  ${masked.slice(0, 80)}`);
          hits++;
          break;
        }
      }
    }
  }
}
walk(root);
console.log(`\nscanned ${scanned} files, ${hits} potential secret(s) found.`);
process.exit(hits ? 1 : 0);
