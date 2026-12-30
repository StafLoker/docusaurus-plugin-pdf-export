# Contributing

## Languages

| What                                                  | Language |
| ----------------------------------------------------- | -------- |
| Documents for people and the interface                | English  |
| Code, comments, commit messages, documents for agents | English  |

## Branches

`main` is the only long-lived branch. Work goes in `feat/...`, `fix/...` or `chore/...` and reaches `main` by pull request with a green CI.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/): `type(scope): subject`, imperative, lowercase, no final period. A commit message names no agent or model.

Types: `feat`, `fix`, `docs`, `refactor`, `test`, `ci`, `chore`.

```
fix(pages): keep unlisted docs out of the pdf
docs: explain chromeArgs
```

## Pull requests

Say what changed and why. A change users notice adds a line under `## [Unreleased]` in `CHANGELOG.md`.

## Checks

`make format-check lint test` before a push. `pre-commit install` runs them on commit and push; the linter is [oml](https://github.com/StafLoker/old-man/tree/main/lint).

## Releases

1. Move the entries of `## [Unreleased]` in `CHANGELOG.md` under `## [X.Y.Z] - date`.
2. Set the same version in `package.json`.
3. Push the tag `vX.Y.Z`.
