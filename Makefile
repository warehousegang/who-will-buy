.PHONY: setup fmt lint test web-test web-build data results sample-results

setup:            ## install Python and web deps locally
	uv sync
	cd web && npm ci

fmt:              ## fix import order and formatting
	uv run ruff check --select I --fix src tests scripts && uv run ruff format src tests scripts

lint:
	uv run ruff check src tests scripts && uv run ruff format --check src tests scripts

test:
	uv run pytest -q

web-test:         ## Vitest for web/src
	cd web && npm test

web-build:        ## type-check and build the page into web/dist
	cd web && npm run build

data:             ## download the dataset into data/ (not committed)
	uv run python scripts/fetch_data.py data/hillstrom.csv

results:          ## run the pipeline on the real data and write the page's results
	uv run python -m buy.report data/hillstrom.csv web/public/results.json

sample-results:   ## run the pipeline on the test fixture, for the page's tests
	uv run python -m buy.report tests/fixtures/hillstrom_sample.csv web/src/fixtures/results.sample.json
