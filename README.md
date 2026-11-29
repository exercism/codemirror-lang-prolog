# @exercism/codemirror-lang-prolog

This repo gives CodeMirror 6 support for [SWI-Prolog](https://www.swi-prolog.org), with a
hand-written Lezer grammar. Exercism uses it in the Prolog editor on [exercism.org](https://exercism.org).
The package is in [`packages/codemirror-lang-swipl`](packages/codemirror-lang-swipl), and is
published as `@exercism/codemirror-lang-prolog`. Its README describes the completion, and lists
what the grammar parses and what it leaves out.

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

## Contributing

Please read about how to [contribute to Exercism](https://exercism.org/docs/building).
Be sure to read the Exercism [Code of Conduct](https://exercism.org/docs/using/legal/code-of-conduct).
