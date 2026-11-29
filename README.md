# lang-prolog

Editor language support for [SWI-Prolog](https://www.swi-prolog.org):
[`codemirror-lang-swipl`](packages/codemirror-lang-swipl), a CodeMirror 6 language with a
hand-written Lezer grammar. Its README lists what it parses and what it leaves out.

This is Exercism's fork. The package is named `@exercism/codemirror-lang-prolog`. It adds
completion of the names defined in the file, library predicates and snippets.

## Working on it

The devshell (`nix develop`, or direnv) has every tool, including `swipl`. In the devshell, run:

```sh
pnpm install
pnpm generate                  # tables from swipl: spec/prolog/, src/tables.ts
.github/scripts/test-all.sh    # every check CI runs
```

`pnpm corpus` parses SWI-Prolog's own library (see `tools/corpus.mjs`) and compares the
results with `tools/check.pl`, a reference reader.

The tables come from the `swi-prolog` version pinned in `flake.lock`. To move to a newer one,
run `nix flake update`, run `pnpm generate` in the new devshell, and commit the table diff.

## Releasing

See `.github/workflows/release.yml`.
