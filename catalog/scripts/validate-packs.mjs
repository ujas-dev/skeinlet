#!/usr/bin/env node
/**
 * validate-packs.mjs — stdlib-only catalog health check (original).
 * Verifies every pack has frontmatter with name + description, flags duplicates,
 * and prints live counts per kind. Exit 1 on any problem.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url))); // catalog/
const kinds = {
  agents: (n) => n.endsWith(".md"),
  commands: (n) => n.endsWith(".md"),
  rules: (n) => n.endsWith(".md"),
  workflows: (n) => n.endsWith(".yaml") || n.endsWith(".yml"),
  skills: (n) => false, // handled specially (folders with SKILL.md)
};

function listSkills() {
  const dir = path.join(root, "skills");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, "SKILL.md")))
    .map((d) => ({ name: d, file: path.join(dir, d, "SKILL.md") }));
}
function listFlat(kind) {
  const dir = path.join(root, kind);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(kinds[kind]).map((n) => ({ name: n.replace(/\.(md|yaml|yml)$/, ""), file: path.join(dir, n) }));
}
function frontmatter(text) {
  const m = text.match(/^---\s*\n([\s\S]*?)\n---/);
  if (!m) return null;
  const data = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2].replace(/^["']|["']$/g, "").trim();
  }
  return data;
}

let problems = 0, total = 0;
const seen = new Map();
function check(kind, items) {
  const names = new Set();
  for (const it of items) {
    total++;
    const text = fs.readFileSync(it.file, "utf8");
    const fm = frontmatter(text);
    const label = kind + ":" + it.name;
    if (kind === "workflows") {
      if (!/^\s*description:/m.test(text) && !(fm && fm.description)) { console.error("MISSING description", label, it.file); problems++; }
    } else {
      if (!fm) { console.error("MISSING frontmatter", label, it.file); problems++; }
      else if (!fm.name || !fm.description) { console.error("frontmatter missing name/description", label, it.file); problems++; }
    }
    if (names.has(it.name)) { console.error("DUPLICATE", label, it.file); problems++; }
    names.add(it.name);
    seen.set(label, it.file);
  }
  console.log(kind.padEnd(10), String(items.length).padStart(3));
}

for (const kind of ["agents", "skills", "commands", "workflows", "rules"]) {
  check(kind, kind === "skills" ? listSkills() : listFlat(kind));
}
console.log("-".repeat(16));
console.log("total".padEnd(10), String(total).padStart(3));
const g = path.join(root, "guardrails.md");
if (!fs.existsSync(g)) { console.error("MISSING guardrails.md"); problems++; }
else {
  const gt = fs.readFileSync(g, "utf8");
  const clauses = (gt.match(/^## \d+\./gm) || []).length;
  console.log("guardrails", String(clauses).padStart(3), "clauses");
  if (clauses < 6) { console.error("guardrails has fewer than 6 clauses"); problems++; }
}
if (problems) { console.error("\nFAILED with " + problems + " problem(s)"); process.exit(1); }
console.log("\nOK — all packs have frontmatter and descriptions");
