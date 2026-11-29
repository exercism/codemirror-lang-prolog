# lang-prolog

Editor language support for [SWI-Prolog](https://www.swi-prolog.org):
[`codemirror-lang-swipl`](packages/codemirror-lang-swipl), a CodeMirror 6 language with a
hand-written Lezer grammar. Its README lists what it parses and what it leaves out.

This is Exercism's fork. The package is named `@exercism/codemirror-lang-prolog`. It adds
completion of the names defined in the file, library predicates and snippets.

## Install

```sh
npm install @exercism/codemirror-lang-prolog
```

## Working on it

The devshell (`nix develop`, or direnv) has every tool, including `swipl`. In the devshell, run:

```sh
pnpm install
pnpm generate                  # tables from swipl: spec/prolog/, src/tables.ts
.github/scripts/test-all.sh    # every check, including swipl and the corpus
```

`pnpm corpus` parses SWI-Prolog's own library (see `tools/corpus.mjs`) and compares the
results with `tools/check.pl`, a reference reader.

The tables come from the `swi-prolog` version pinned in `flake.lock`. To move to a newer one,
run `nix flake update`, run `pnpm generate` in the new devshell, and commit the table diff.

If you don't use the devshell, install Node 24 and pnpm (the version given in `packageManager`
in `package.json`). That is enough to build and test the package:

```sh
pnpm install
pnpm -r run build
pnpm -r test
```

## Releasing

Set `version` in `packages/codemirror-lang-swipl/package.json`, add its section to
`CHANGELOG.md`, and merge the change into `main`. Then push a tag of the same version
(`v1.0.0`, say). The tag starts `.github/workflows/publish.yml`. The workflow checks that the tag matches the
package's version, builds and tests the package, and publishes it to npm as
`@exercism/codemirror-lang-prolog`.
