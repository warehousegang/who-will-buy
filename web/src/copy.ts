/*
 * Writing rules shared by every section (read these before editing a section file).
 *
 * 1. Open with what the section shows, in one sentence.
 * 2. Define each term the first time it appears. Write for a reader new to machine learning,
 *    in short plain sentences.
 * 3. End with two lines, each under 60 words:
 *      "In plain English:" what the result means without jargon.
 *      "Why it matters for a sales team:" what a marketer would do with it.
 * 4. Every number comes from results.json, never typed into the text.
 */
export const EYEBROW = "A machine learning case study";
export const TITLE ="Who Will Buy?";
export const SUBTITLE = "Predicting who responds to a marketing email, with every step shown";

export const SECTIONS = [
  { id: "question", title: "The question and the data" },
  { id: "baselines", title: "Bars to beat" },
  { id: "models", title: "Three models" },
  { id: "leakage", title: "The leakage trap" },
  { id: "threshold", title: "Choosing a threshold" },
  { id: "roc", title: "ROC curve" },
  { id: "calibration", title: "Are the probabilities honest?" },
  { id: "uncertainty", title: "How sure is it?" },
  { id: "confounding", title: "Did the email work?" },
  { id: "glossary", title: "Glossary" },
] as const;

export const pct = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`;
