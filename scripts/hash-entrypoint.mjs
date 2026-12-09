#!/usr/bin/env node
import fs from "node:fs";
import crypto from "node:crypto";

const target = process.argv[2];
if (!target) {
  console.error("Usage: npm run hash:entrypoint -- <file-or-https-url>");
  process.exit(2);
}

async function readTarget() {
  if (target.startsWith("https://")) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(target, {
        headers: { "User-Agent": "rtl-terminal-skills-hash/0.1" },
        signal: controller.signal,
        redirect: "follow"
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length > 2 * 1024 * 1024) throw new Error("Response exceeds 2 MiB safety limit.");
      return buffer;
    } finally {
      clearTimeout(timeout);
    }
  }
  if (target.startsWith("http://")) throw new Error("Only https:// URLs are accepted.");
  return fs.readFileSync(target);
}

try {
  const buffer = await readTarget();
  const digest = crypto.createHash("sha256").update(buffer).digest("hex");
  console.log(`sha256:${digest}`);
  console.log(`bytes: ${buffer.length}`);
} catch (error) {
  console.error(`Unable to hash ${target}: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
