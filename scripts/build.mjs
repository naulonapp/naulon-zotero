#!/usr/bin/env node
// Builds the plugin: `naulon-zotero.xpi`, and `updates.json`, the manifest Zotero reads at the plugin's
// `update_url` to find a newer version. A release attaches both, and `update_url` names
// `releases/latest/download/updates.json`, so neither asset name may change.
//
//   node scripts/build.mjs [--out _release]          build the version manifest.json names
//   node scripts/build.mjs --check-tag v0.1.1        exit 1 unless the tag is that version
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";

const REPO = "naulonapp/naulon-zotero";
/** What Zotero loads. Tests, docs, scripts and the README stay out of the .xpi. */
export const SHIPPED = ["manifest.json", "bootstrap.js", "content", "locale"];

export const manifestOf = (root) => JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));

/** The tag a release of this version must carry. */
export const tagOf = (manifest) => `v${manifest.version}`;

export function build({ root, out }) {
  const manifest = manifestOf(root);
  const { id, strict_min_version: min, strict_max_version: max } = manifest.applications.zotero;
  const stage = mkdtempSync(join(tmpdir(), "naulon-zotero-"));
  try {
    for (const p of SHIPPED) cpSync(join(root, p), join(stage, p), { recursive: true });
    mkdirSync(out, { recursive: true });
    const xpi = resolve(out, "naulon-zotero.xpi");
    rmSync(xpi, { force: true });
    // -X leaves out extra file attributes, so the same tree zips to the same bytes.
    execFileSync("zip", ["-qrX", xpi, ...SHIPPED], { cwd: stage });
    const hash = createHash("sha256").update(readFileSync(xpi)).digest("hex");
    const updates = {
      addons: {
        [id]: {
          updates: [{
            version: manifest.version,
            update_link: `https://github.com/${REPO}/releases/download/${tagOf(manifest)}/naulon-zotero.xpi`,
            update_hash: `sha256:${hash}`,
            applications: { zotero: { strict_min_version: min, strict_max_version: max } },
          }],
        },
      },
    };
    writeFileSync(resolve(out, "updates.json"), `${JSON.stringify(updates, null, 2)}\n`);
    return { xpi, version: manifest.version, hash };
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = resolve(import.meta.dirname, "..");
  const arg = (name) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > 0 ? process.argv[i + 1] : undefined;
  };
  const tag = arg("check-tag");
  if (tag !== undefined) {
    const want = tagOf(manifestOf(root));
    if (tag !== want) {
      console.error(`tag ${tag} does not match manifest.json, which is ${want}. Bump the version or retag.`);
      process.exit(1);
    }
    console.log(`${tag} matches manifest.json`);
  } else {
    const r = build({ root, out: resolve(arg("out") ?? "_release") });
    console.log(`naulon-zotero.xpi ${r.version} sha256:${r.hash}`);
  }
}
