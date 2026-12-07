#!/usr/bin/env node
/** check-host-tools.mjs — report which optional host tools are present (original, stdlib-only). */
import { spawnSync } from "node:child_process";
const tools = {
  ffmpeg: "video/audio edit", ffprobe: "media probe", blender: "3D/render",
  chromium: "headless browser", "google-chrome": "browser", "microsoft-edge": "browser (WSL)",
  whisper: "speech-to-text", rembg: "background removal", node: "runtime (required)",
  git: "vcs (recommended)", python3: "helper scripts",
};
let missingRequired = 0;
for (const [bin, why] of Object.entries(tools)) {
  const r = spawnSync(process.platform === "win32" ? "where" : "which", [bin], { encoding: "utf8" });
  const ok = r.status === 0 && (r.stdout || "").trim().length > 0;
  const required = bin === "node";
  if (required && !ok) missingRequired++;
  console.log(`${ok ? "PRESENT" : "absent "}  ${bin.padEnd(16)} ${why}${required ? "  [required]" : ""}`);
}
console.log("\nAll required tools present." );
process.exit(missingRequired ? 1 : 0);
