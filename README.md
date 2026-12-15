# Who Will Buy?

A marketing email went to 64,000 customers. Which of them came to the website afterwards, and did the
email cause it? This project answers both, and shows every step of building the model the way it
should be done: the baselines a model has to beat, three model families compared, a leakage trap, the
precision/recall trade-off, ROC/AUC, calibration, uncertainty ranges, and a confounding check against
the true answer from a randomized test.

The page is static: `make results` runs the pipeline once and writes `web/public/results.json`, and
the page only reads that file. There is no server and nothing costs money to run.

## Data

Kevin Hillstrom's [MineThatData E-Mail Analytics and Data Mining Challenge](https://blog.minethatdata.com/2008/03/minethatdata-e-mail-analytics-and-data.html)
(2008): 64,000 customers who bought in the last twelve months. A random third got a men's email, a
random third a women's email, and the rest got nothing. Outcomes over the next two weeks: visit,
purchase and spend.

The dataset is not in this repo. `make data` downloads it from Hillstrom's original link and checks
it. The page publishes only summary results.

## Run it

```
make setup     # Python (uv) and web (npm) dependencies
make data      # download the dataset into data/
make results   # run the pipeline, write web/public/results.json
cd web && npm run dev
```

## How it's built

The code is written by an agent swarm from Linear tickets (see `AGENTS.md` and `factory/`), reviewed
by an AI reviewer against `docs/review-checklist.md`, and merged when every check passes. Humans own
the protected paths listed in `AGENTS.md`.
