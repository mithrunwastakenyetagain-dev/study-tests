#!/usr/bin/env node
/**
 * validate_data.js — Pure Node zero-dependency validator for Biology Practice Lab (v6)
 * Checks schema compliance, diagram existence, duplicate IDs, and manifest counts.
 */

const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const MANIFEST_PATH = path.join(ROOT, "data", "manifest.json");
const CHAPTERS_DIR = path.join(ROOT, "data", "chapters");
const VALID_TYPES = new Set(["mcq", "assertion_reason", "match_table", "statement"]);
const REQUIRED_FIELDS = [
  "id",
  "chapter_id",
  "source_test",
  "type",
  "stem",
  "options",
  "answer",
  "explanation",
  "diagram",
];

const errors = [];
function fail(msg) {
  errors.push(msg);
}

if (!fs.existsSync(MANIFEST_PATH)) {
  console.error("FATAL: Missing data/manifest.json");
  process.exit(1);
}

let manifest;
try {
  manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
} catch (err) {
  console.error("FATAL: Invalid JSON in data/manifest.json:", err.message);
  process.exit(1);
}

if (!Array.isArray(manifest.chapters)) {
  console.error("FATAL: manifest.chapters must be an array");
  process.exit(1);
}

const chapterIds = new Set();
const manifestMap = new Map();
for (const ch of manifest.chapters) {
  if (!ch || !ch.id) {
    fail("Manifest chapter entry missing id");
    continue;
  }
  if (chapterIds.has(ch.id)) fail(`Duplicate chapter id in manifest: ${ch.id}`);
  chapterIds.add(ch.id);
  manifestMap.set(ch.id, ch);
}

const seenQuestionIds = new Map();
const foundDiagrams = new Set();
let totalQuestions = 0;
let populatedFiles = 0;

if (!fs.existsSync(CHAPTERS_DIR)) {
  fail("Missing data/chapters directory");
} else {
  const files = fs.readdirSync(CHAPTERS_DIR).filter((f) => f.endsWith(".json")).sort();
  for (const file of files) {
    populatedFiles++;
    const fullPath = path.join(CHAPTERS_DIR, file);
    let data;
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf8"));
    } catch (err) {
      fail(`${file}: Invalid JSON (${err.message})`);
      continue;
    }

    const chId = data.id || path.basename(file, ".json");
    const mEntry = manifestMap.get(chId);
    if (!mEntry) {
      fail(`${file}: chapter id "${chId}" not found in data/manifest.json`);
    }

    if (!Array.isArray(data.questions)) {
      fail(`${file}: "questions" must be an array`);
      continue;
    }

    if (mEntry && mEntry.count !== data.questions.length) {
      fail(
        `${file}: manifest count mismatch (manifest.count=${mEntry.count}, actual=${data.questions.length})`
      );
    }

    data.questions.forEach((q, idx) => {
      const loc = `${file}[${idx}] (id=${q && q.id !== undefined ? q.id : "MISSING"})`;
      if (!q || typeof q !== "object") {
        fail(`${loc}: question must be an object`);
        return;
      }

      for (const field of REQUIRED_FIELDS) {
        if (!(field in q)) {
          fail(`${loc}: missing required field "${field}"`);
        }
      }

      if (q.id === undefined || q.id === null || q.id === "") {
        fail(`${loc}: invalid id`);
      } else {
        const key = String(q.id);
        if (seenQuestionIds.has(key)) {
          fail(`${loc}: duplicate question id ${key} (also in ${seenQuestionIds.get(key)})`);
        } else {
          seenQuestionIds.set(key, file);
        }
      }

      if (!chapterIds.has(q.chapter_id)) {
        fail(`${loc}: chapter_id "${q.chapter_id}" does not exist in manifest.json`);
      }

      if (!q.source_test || typeof q.source_test !== "string") {
        fail(`${loc}: source_test must be a non-empty string`);
      }

      if (!VALID_TYPES.has(q.type)) {
        fail(`${loc}: invalid type "${q.type}" (expected ${Array.from(VALID_TYPES).join(" | ")})`);
      }

      if (typeof q.stem !== "string" || !q.stem.trim()) {
        fail(`${loc}: stem must be a non-empty string`);
      }

      if (!Array.isArray(q.options) || q.options.length !== 4) {
        fail(`${loc}: options must be an array of length 4`);
      }

      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) {
        fail(`${loc}: answer must be an integer 0..3 (got ${JSON.stringify(q.answer)})`);
      }

      if (typeof q.explanation !== "string") {
        fail(`${loc}: explanation must be a string`);
      }

      if (q.diagram !== null) {
        if (typeof q.diagram !== "string" || !q.diagram.trim()) {
          fail(`${loc}: diagram must be null or a valid relative path string`);
        } else {
          const resolved = path.resolve(ROOT, q.diagram);
          if (!resolved.startsWith(ROOT)) {
            fail(`${loc}: diagram path escapes repo root: ${q.diagram}`);
          } else if (!fs.existsSync(resolved)) {
            fail(`${loc}: diagram file not found on disk: ${q.diagram}`);
          } else {
            foundDiagrams.add(q.diagram);
          }
        }
      }

      totalQuestions++;
    });
  }
}

// Verify manifest entries with count > 0 actually have a JSON file on disk
for (const ch of manifest.chapters) {
  if ((ch.count || 0) > 0) {
    if (!ch.file) {
      fail(`manifest chapter ${ch.id} has count=${ch.count} but file=null`);
    } else {
      const f = path.resolve(ROOT, ch.file);
      if (!fs.existsSync(f)) {
        fail(`manifest chapter ${ch.id} points to missing file: ${ch.file}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`VALIDATION FAILED (${errors.length} error${errors.length === 1 ? "" : "s"}):`);
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}

console.log(
  `VALIDATION PASSED: ${manifest.chapters.length} chapters, ${populatedFiles} populated chapter JSONs, ${totalQuestions} questions, ${foundDiagrams.size} verified diagrams, 0 errors.`
);
process.exit(0);
