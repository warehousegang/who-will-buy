// The shape of results.json, defined once. `src/buy/report.py` writes it; the page reads it.

export type Point = [number, number]; // [false positive rate, true positive rate]
export type Interval = [number, number, number]; // [estimate, low, high]

export interface Meta {
  rows: number;
  emailed_rows: number;
  visit_rate: number;
  conversion_rate: number;
  split_sizes: { train: number; validation: number; test: number };
  seed: number;
  split_note: string;
}

export interface Baseline {
  name: string;
  auc: number;
  brier: number;
  precision: number;
  recall: number;
}

export interface Scores {
  auc: number;
  brier: number;
  log_loss: number;
}

export interface Models {
  chosen: string;
  reason: string;
  results: Record<string, { params: Record<string, number>; val: Scores; test: Scores }>;
}

export interface ThresholdRow {
  threshold: number;
  precision: number;
  recall: number;
  f1: number;
  flagged: number;
}

export interface Roc {
  auc: number;
  points: Point[];
}

export interface CalibrationBin {
  lo: number;
  hi: number;
  mean_pred: number;
  observed: number;
  count: number;
}

export interface Calibration {
  raw: { brier: number; calibration_bins: CalibrationBin[] };
  platt: { brier: number; calibration_bins: CalibrationBin[] };
  isotonic: { brier: number; calibration_bins: CalibrationBin[] };
  best: string;
}

export interface Results {
  meta: Meta;
  baselines: Baseline[];
  models: Models;
  threshold_curve: { rows: ThresholdRow[]; default_threshold: number };
  roc: Record<string, Roc> & { best_baseline: Roc & { name: string } };
  calibration: Calibration;
  uncertainty: {
    auc: { point: number; low: number; high: number };
    brier: { point: number; low: number; high: number };
    abstain: { abstained: number; precision: number; recall: number };
    examples: { recency: number; history: number; low: number; middle: number; high: number }[];
    examples_note: string;
  };
  leakage: { clean_auc: number; leaky_auc: number; flagged: Record<string, string>; note: string };
  confounding: {
    true: Interval;
    naive: Interval;
    stratified: Interval;
    ipw: Interval;
    skipped_rows: number;
    note: string;
  };
  rare_event: {
    model: string;
    rate: number;
    test_auc: number;
    precision_top10: number;
    top10_count: number;
    note: string;
  };
}

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const isStr = (x: unknown): x is string => typeof x === "string";
const numbers = (x: unknown, keys: string[]): boolean =>
  isObj(x) && keys.every((k) => isNum(x[k]));
const isList = (x: unknown, ok: (v: unknown) => boolean): boolean => Array.isArray(x) && x.every(ok);
const isInterval = (x: unknown): boolean => isList(x, isNum) && (x as unknown[]).length === 3;
const isRoc = (x: unknown): boolean =>
  isObj(x) &&
  isNum(x.auc) &&
  isList(x.points, (p) => isList(p, isNum) && (p as unknown[]).length === 2);
const SCORES = ["auc", "brier", "log_loss"];

/** True when `x` has the shape of `Results` (keys and value types, not value ranges). */
export function isResults(x: unknown): x is Results {
  if (!isObj(x)) return false;
  const { meta, baselines, models, threshold_curve: tc, roc, calibration, uncertainty } = x;
  const { leakage, confounding, rare_event: rare } = x;
  if (!isObj(meta) || !numbers(meta, ["rows", "emailed_rows", "visit_rate", "conversion_rate", "seed"]))
    return false;
  if (!numbers(meta.split_sizes, ["train", "validation", "test"]) || !isStr(meta.split_note))
    return false;
  if (!isList(baselines, (b) => isObj(b) && isStr(b.name) && numbers(b, ["auc", "brier", "precision", "recall"])))
    return false;
  if (!isObj(models) || !isStr(models.chosen) || !isStr(models.reason) || !isObj(models.results))
    return false;
  if (!Object.values(models.results).every((m) => isObj(m) && numbers(m.val, SCORES) && numbers(m.test, SCORES)))
    return false;
  if (!isObj(tc) || !isNum(tc.default_threshold)) return false;
  if (!isList(tc.rows, (r) => numbers(r, ["threshold", "precision", "recall", "f1", "flagged"])))
    return false;
  if (!isObj(roc) || !isRoc(roc.best_baseline) || !Object.values(roc).every(isRoc)) return false;
  if (!isObj(calibration) || !isStr(calibration.best)) return false;
  const variants = ["raw", "platt", "isotonic"].map((k) => calibration[k]);
  if (!variants.every((v) => isObj(v) && isNum(v.brier) && Array.isArray(v.calibration_bins)))
    return false;
  if (!isObj(uncertainty) || !numbers(uncertainty.auc, ["point", "low", "high"])) return false;
  if (!numbers(uncertainty.brier, ["point", "low", "high"])) return false;
  if (!numbers(uncertainty.abstain, ["abstained", "precision", "recall"])) return false;
  if (!isList(uncertainty.examples, (e) => numbers(e, ["recency", "history", "low", "middle", "high"])))
    return false;
  if (!isObj(leakage) || !numbers(leakage, ["clean_auc", "leaky_auc"]) || !isObj(leakage.flagged))
    return false;
  if (!isObj(confounding) || !["true", "naive", "stratified", "ipw"].every((k) => isInterval(confounding[k])))
    return false;
  return isObj(rare) && numbers(rare, ["rate", "test_auc", "precision_top10", "top10_count"]);
}
