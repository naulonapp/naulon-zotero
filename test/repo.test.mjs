import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkProse } from "../scripts/prose-voice.mjs";

const root = resolve(import.meta.dirname, "..");
const self = fileURLToPath(import.meta.url);

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (entry === ".git" || entry === "node_modules" || entry === "_release") continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (/\.(mjs|js|json|md|ftl|xhtml|css|svg|yml|yaml|sh)$/.test(entry) || entry === "commit-msg") yield full;
  }
}

// Assembled at runtime so this file does not match its own rule.
const PRIVATE = [
  new RegExp(["naulon", "cloud"].join("-"), "i"),
  new RegExp(["sanctum", "website"].join("-"), "i"),
  new RegExp(["inner", "axiom"].join(""), "i"),
];

test("no file names a private repository or the private reference publisher", () => {
  const found = [];
  for (const file of walk(root)) {
    if (file === self) continue;
    const text = readFileSync(file, "utf8");
    for (const re of PRIVATE) if (re.test(text)) found.push(`${relative(root, file)}: ${re}`);
  }
  assert.deepEqual(found, []);
});

test("what a stranger reads here carries no generated-prose tell", () => {
  const published = ["README.md", "CHANGELOG.md", "CONTRIBUTING.md", "SECURITY.md", ".github/PULL_REQUEST_TEMPLATE.md"];
  const found = [];
  for (const p of published) {
    assert.ok(existsSync(join(root, p)), `${p} exists`);
    for (const f of checkProse(readFileSync(join(root, p), "utf8"))) found.push(`${p}:${f.line} ${f.rule} ${f.detail}`);
  }
  assert.deepEqual(found, []);
});
