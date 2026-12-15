# who-will-buy: Claude Code rules

`CLAUDE.md` and `AGENTS.md` hold the same rules. Agents read whichever one their tool loads.

## What this is

A public page that predicts which customers visit a store's website after a marketing email, and
shows every modeling step done right: baselines, three model families, leakage, precision and recall,
ROC/AUC, calibration, uncertainty and confounding. Data: Kevin Hillstrom's MineThatData email
challenge (64,000 customers, emails sent at random).

## Stack

- Python 3.12 with uv: the pipeline in `src/buy/` (numpy, pandas, scikit-learn). `make results` runs
  it and writes `web/public/results.json`, the only file the page reads.
- Page: React 19 + Vite + TypeScript in `web/`, charts in plain SVG, hosted on GitHub Pages. No
  server, no API keys.
- Tests: pytest in `tests/`, Vitest (jsdom, Testing Library) in `web/src/**/*.test.{ts,tsx}`.
  Lint: ruff.
- The nightly swarm lives in `factory/` and `.github/workflows/`. It picks Linear tickets labelled
  `agent-ready-buy`. When the review blocks an agent PR, `autofix.yml` sends its must-fix findings
  back to an agent on the same branch, up to 2 rounds, then labels the PR and ticket `needs-human`.

## Commands

| Command | What it does |
| --- | --- |
| `make fmt` | Fix import order and formatting (ruff) |
| `make lint` | `ruff check` and `ruff format --check` on `src` and `tests` |
| `make test` | pytest (no network, no real data) |
| `make web-test` | Vitest for `web/src` |
| `make web-build` | Type-check and build the page into `web/dist` |
| `make sample-results` | Run the pipeline on the test fixture, writing `web/src/fixtures/results.sample.json` |
| `make data` | Download the dataset into `data/` (humans and the results workflow only) |
| `make results` | Run the pipeline on the real data (humans and the results workflow only) |

Full check before a PR: `make lint && make test && make web-test && make web-build`

## Rules

1. Keep PRs small: one ticket per PR.
2. A PR may change at most 400 code lines (additions + deletions). Tests (`*.test.*`, `*.spec.*`,
   `tests/**`), lock files (`package-lock.json`, `uv.lock`) and generated JSON
   (`web/public/results.json`, `web/src/fixtures/**`) are not counted. `factory/pr-size.ts` computes
   the number. Split work that is bigger.
3. Never edit a test's expected value to make it pass. If a test looks wrong, stop and ask a human.
4. Never touch the protected paths. Humans own them, and a PR that changes one always waits for a
   human merge: `CLAUDE.md` and `AGENTS.md` (anywhere, any case); anything under `.github/`,
   `factory/`, `scripts/` or `data/`; `docs/review-checklist.md`, `Makefile`, `pyproject.toml`,
   `uv.lock`, `web/package.json`, `web/package-lock.json`, `web/vite.config.ts`,
   `web/vitest.config.ts`, `web/tsconfig.json`, `web/index.html` and `web/public/results.json`.
   `factory/protected-paths.ts` is the source of truth for this list.
5. Only change files inside the ticket's allowed paths.
6. No secrets in code.
7. Write the failing test first, then the code.
8. Fill in the task contract in the PR, with evidence for each acceptance item.
9. Tests never use the network or the real dataset in `data/`. Use the fixtures in `tests/fixtures/`
   and `web/src/fixtures/`, or synthetic data made in the test with a fixed seed.
10. Honest results: every random step takes `seed=7`; the test set is scored only after the model is
    chosen and calibrated, and nothing is tuned on it; no number on the page is hard-coded, it comes
    from `results.json`.
11. No new dependencies (Python or npm). Use what is already in `pyproject.toml` and
    `web/package.json`.
12. Write for a reader who is new to machine learning: define each term the first time it appears,
    and prefer short plain sentences.
