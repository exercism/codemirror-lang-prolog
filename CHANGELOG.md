## 1.0.1

The README is restructured. This release is the first published from GitHub Actions, with npm provenance.

# Changelog

All notable changes to `codemirror-lang-swipl` are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[semantic versioning](https://semver.org/spec/v2.0.0.html) over what the package
exposes: node names and the exported JavaScript API.

The SWI-Prolog version the operator and built-in tables come from is recorded in
`spec/prolog/SOURCE`; it moves with `flake.lock`, not with the package version.

## [Unreleased]

## [1.0.0]

This is Exercism's first release of the package, published as
`@exercism/codemirror-lang-prolog`. It adds completion of the names defined in
the file, library predicates and snippets.

## [0.1.1] - 2026-11-12

### Changed

- No changes to what the package contains. Releases are now staged on npm with
  `npm stage publish` and go live once a maintainer approves them with 2FA; this is the
  first release made that way.

## [0.1.0] - 2026-11-12

### Added

- `codemirror-lang-swipl`: a CodeMirror 6 language (Lezer parser) for SWI-Prolog 7+
  syntax, with highlighting, indentation, folding and completion of built-in
  predicates; operator and built-in tables from SWI-Prolog 10.0.2.
