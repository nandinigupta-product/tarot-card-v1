#!/usr/bin/env node
/**
 * Build assets/cards/cards.json by matching your downloaded images in assets/cards/raw/
 * Works with many naming styles (spaces/underscores/hyphens/case).
 *
 * Usage:
 *   node scripts/build-manifest.mjs
 *
 * Output:
 *   assets/cards/cards.json  (78 entries)
 *
 * Optional:
 *   Set COPY_TO_CANONICAL=1 to copy + rename images into assets/cards/rws/{id}.(ext)
 *   Example:
 *     COPY_TO_CANONICAL=1 node scripts/build-manifest.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, "..");
const RAW_DIR = path.join(ROOT, "assets", "cards", "raw");
const OUT_DIR = path.join(ROOT, "assets", "cards");
const CANONICAL_JSON = path.join(__dirname, "cards-canonical.json");

const CANONICAL_OUT_DIR = path.join(ROOT, "assets", "cards", "rws");
const COPY_TO_CANONICAL = process.env.COPY_TO_CANONICAL === "1";

function norm(s) {
  return s
    .toLowerCase()
    .replace(/\.(png|jpg|jpeg|webp)$/i, "")
    .replace(/[\s\-_]+/g, " ")
    .replace(/[^a-z0-9 ]/g, "")
    .trim();
}
function tokens(s){ return new Set(norm(s).split(" ").filter(Boolean)); }

function score(candidateName, canonName) {
  // token overlap score (Jaccard-ish)
  const a = tokens(candidateName);
  const b = tokens(canonName);
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  const union = a.size + b.size - inter || 1;
  // bonus for exact substring match
  const ns = norm(candidateName);
  const cs = norm(canonName);
  const bonus = ns.includes(cs) || cs.includes(ns) ? 0.25 : 0;
  return inter / union + bonus;
}

function main() {
  if (!fs.existsSync(RAW_DIR)) {
    console.error("Missing folder:", RAW_DIR);
    process.exit(1);
  }
  const canonical = JSON.parse(fs.readFileSync(CANONICAL_JSON, "utf-8"));

  const files = fs.readdirSync(RAW_DIR)
    .filter(f => /\.(png|jpg|jpeg|webp)$/i.test(f))
    .map(f => ({
      file: f,
      full: path.join(RAW_DIR, f),
      n: norm(f),
    }));

  if (files.length === 0) {
    console.error("No images found in", RAW_DIR);
    console.error("Put your 78 downloaded card images there first.");
    process.exit(1);
  }

  const used = new Set();
  const out = [];
  const missing = [];

  for (const c of canonical) {
    let best = null;
    for (const f of files) {
      if (used.has(f.file)) continue;
      const s = score(f.file, c.name);
      if (!best || s > best.s) best = { ...f, s };
    }
    if (!best || best.s < 0.22) { // threshold
      missing.push(c.name);
      continue;
    }
    used.add(best.file);

    const ext = path.extname(best.file).toLowerCase();
    let imgPath = `assets/cards/raw/${best.file}`;

    if (COPY_TO_CANONICAL) {
      fs.mkdirSync(CANONICAL_OUT_DIR, { recursive: true });
      const dest = path.join(CANONICAL_OUT_DIR, `${c.id}${ext}`);
      fs.copyFileSync(best.full, dest);
      imgPath = `assets/cards/rws/${c.id}${ext}`;
    }

    out.push({
      ...c,
      img: imgPath,
    });
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, "cards.json"), JSON.stringify(out, null, 2), "utf-8");

  console.log("✅ Wrote:", path.join("assets", "cards", "cards.json"));
  console.log("Matched:", out.length, "/ 78");

  if (missing.length) {
    console.log("\n⚠️ Missing matches (rename these files to include the card name, or add the missing images):");
    for (const m of missing) console.log(" -", m);
  }

  const unused = files.filter(f => !used.has(f.file));
  if (unused.length) {
    console.log("\nℹ️ Unused files:", unused.length);
    for (const u of unused.slice(0, 10)) console.log(" -", u.file);
    if (unused.length > 10) console.log(" ...");
  }

  if (COPY_TO_CANONICAL) {
    console.log("\n📁 Copied + renamed into:", path.join("assets","cards","rws"));
  }
}

main();
