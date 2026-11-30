# Contributing

Bug reports, fixes and translations are welcome. Open an issue first for anything bigger than a fix,
so we can agree on the shape before you build it.

## Run it

```sh
git config core.hooksPath .githooks   # once: checks your commit messages
npm test
npm run build
```

`content/plugin.mjs` is the only file that calls Zotero. The rules (what a pin is, how naulon is
asked, what a sealed document looks like) live in `pin.mjs`, `oauth.mjs`, `client.mjs` and
`manuscript.mjs`, and each has tests in `test/` that run without Zotero. A change to `plugin.mjs` is
proven by loading the plugin into Zotero, as the README describes, and saying in the pull request what
you did there.

Strings live in `locale/<language>/naulon-zotero.ftl`. Add a message to every language in the same
change; `test/l10n.test.mjs` fails when one is missing or when the variables differ.

## Commits

A subject completes the sentence "applied, this commit will ...", for example
`fix(reader): keep the pin button when the popup redraws`.

- Conventional Commits: `type(scope): summary`, from feat, fix, docs, chore, refactor, test, perf,
  build, ci, style, revert, release.
- 72 characters at most, written in the imperative.
- No em dashes, and no tool-attribution trailers.
- The body says why, when that is not obvious from the diff.

`.githooks/commit-msg` checks all of this with `scripts/prose-voice.mjs`, the same checker naulon's
other repositories use.

## Releasing

1. Bump `version` in `manifest.json` and add a `## v<version>` section to `CHANGELOG.md`.
2. Merge, then tag the merge commit `v<version>` and push the tag.

The release workflow refuses a tag that does not match `manifest.json`, runs the tests, and attaches
`naulon-zotero.xpi` and `updates.json` to the release. Zotero finds new versions through
`releases/latest/download/updates.json`, so both file names are fixed.
