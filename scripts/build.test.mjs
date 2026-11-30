import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build, manifestOf, tagOf } from "./build.mjs";

const root = resolve(import.meta.dirname, "..");

test("the .xpi holds the plugin at its root, without tests, docs or scripts, and updates.json points at it by hash", () => {
  const out = mkdtempSync(join(tmpdir(), "naulon-zotero-build-"));
  try {
    const { xpi, version } = build({ root, out });
    const files = execFileSync("unzip", ["-Z1", xpi], { encoding: "utf8" }).split("\n").filter(Boolean);
    for (const f of ["manifest.json", "bootstrap.js", "content/plugin.mjs", "content/pin.mjs", "locale/en-US/naulon-zotero.ftl", "locale/ja-JP/naulon-zotero.ftl"]) {
      assert.ok(files.includes(f), `${f} ships`);
    }
    assert.deepEqual(files.filter((f) => /^(test|docs|scripts)\/|^README\.md$|^package\.json$/.test(f)), []);
    const u = JSON.parse(readFileSync(join(out, "updates.json"), "utf8")).addons["zotero@naulon.app"].updates[0];
    assert.equal(u.version, version);
    assert.equal(u.update_link, `https://github.com/naulonapp/naulon-zotero/releases/download/v${version}/naulon-zotero.xpi`);
    assert.equal(u.update_hash, `sha256:${createHash("sha256").update(readFileSync(xpi)).digest("hex")}`);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("Zotero looks for updates in this repository's latest release", () => {
  const m = manifestOf(root);
  assert.equal(m.applications.zotero.update_url, "https://github.com/naulonapp/naulon-zotero/releases/latest/download/updates.json");
  assert.equal(m.homepage_url, "https://github.com/naulonapp/naulon-zotero");
});

test("a release tag must name the version manifest.json carries", () => {
  const script = join(root, "scripts/build.mjs");
  const good = tagOf(manifestOf(root));
  assert.equal(spawnSync("node", [script, "--check-tag", good]).status, 0);
  assert.equal(spawnSync("node", [script, "--check-tag", "v9.9.9"]).status, 1);
});
