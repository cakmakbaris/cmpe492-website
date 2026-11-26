// Aggregate numbers only. No patient identifiers, no patient text.
// Labels are provisional, name-only, four-category (F/P/R/U); success = F or P.

const RUNS = {
  all_tests: { name: "All-tests",            short: "All-tests",  color: "var(--m-at)",
               n: 671, top1: 392, top3: 495,
               top1_dist: { F: 201, P: 191, R: 171, U: 108 }, best3_dist: { F: 248, P: 247, R: 147, U: 29 } },
  stepwise:  { name: "Stepwise",              short: "Stepwise",   color: "var(--m-sw)",
               n: 674, top1: 352, top3: 472,
               top1_dist: { F: 152, P: 200, R: 237, U: 85 },  best3_dist: { F: 205, P: 267, R: 171, U: 31 } },
  thinking:  { name: "All-tests + thinking",  short: "Thinking",   color: "var(--m-th)",
               n: 670, top1: 380, top3: 499,
               top1_dist: { F: 171, P: 209, R: 205, U: 85 },  best3_dist: { F: 226, P: 273, R: 144, U: 27 } },
};

// Paired comparison on the patients both runs share. Keys are "A__B" (A = "from", B = "to").
const PAIRS = {
  all_tests__stepwise: { n: 671,
    top1: { both_ok: 283, fail_to_ok: 66, ok_to_fail: 109, both_fail: 213 },
    top3: { both_ok: 401, fail_to_ok: 68, ok_to_fail: 94, both_fail: 108 },
    matrix: { FF:107, FP:59, FR:26, FU:9, PF:21, PP:96, PR:56, PU:18, RF:16, RP:29, RR:109, RU:17, UF:5, UP:16, UR:46, UU:41 } },
  all_tests__thinking: { n: 670,
    top1: { both_ok: 310, fail_to_ok: 70, ok_to_fail: 82, both_fail: 208 },
    top3: { both_ok: 436, fail_to_ok: 63, ok_to_fail: 59, both_fail: 112 },
    matrix: { FF:124, FP:52, FR:21, FU:4, PF:24, PP:110, PR:47, PU:10, RF:11, RP:31, RR:107, RU:22, UF:12, UP:16, UR:30, UU:49 } },
  stepwise__thinking: { n: 670,
    top1: { both_ok: 273, fail_to_ok: 107, ok_to_fail: 75, both_fail: 215 },
    top3: { both_ok: 410, fail_to_ok: 89, ok_to_fail: 58, both_fail: 113 },
    matrix: { FF:92, FP:28, FR:22, FU:6, PF:39, PP:114, PR:33, PU:14, RF:30, RP:45, RR:132, RU:30, UF:10, UP:22, UR:18, UU:35 } },
};

// Qwen-Scope SAE (Qwen3.5-9B, layer 15, 64K features, TopK 100): mean activation over input tokens,
// AUROC for separating patients whose reference mentions the concept. n = patients with the concept.
const SAE9B = [
  { concept: "Bone fracture",           feature: 48931, label: "bone fractures and injuries",       n: 54, auroc: 0.98 },
  { concept: "Seizure / epilepsy",      feature: 6220,  label: "epilepsy or seizures",              n: 13, auroc: 0.98 },
  { concept: "Pregnancy / delivery",    feature: 27444, label: "pregnancy and childbearing",        n: 11, auroc: 0.97 },
  { concept: "Biliary / cholecystitis", feature: 2956,  label: "biliary duct, gallbladder, bile",   n: 35, auroc: 0.95 },
  { concept: "Psychosis",               feature: 36153, label: "schizophrenia and psychosis",       n: 21, auroc: 0.95 },
  { concept: "Diabetes",                feature: 20042, label: "diabetes mellitus",                 n: 8,  auroc: 0.94 },
  { concept: "Abscess / infection",     feature: 28435, label: "abscesses and infections",          n: 33, auroc: 0.94 },
  { concept: "Vertigo",                 feature: 29231, label: "dizziness, vertigo, balance",       n: 9,  auroc: 0.94 },
  { concept: "Major depression",        feature: 16132, label: "major depressive disorder",         n: 21, auroc: 0.92 },
  { concept: "Stroke / TIA",            feature: 54849, label: "stroke",                            n: 24, auroc: 0.91 },
  { concept: "Arrhythmia",              feature: 26330, label: "cardiac rhythm and rate",           n: 18, auroc: 0.91 },
  { concept: "Pancreatitis",            feature: 29477, label: "pancreatitis",                      n: 15, auroc: 0.90 },
  { concept: "Colitis / IBD",           feature: 32830, label: "gastrointestinal, digestive",       n: 23, auroc: 0.90 },
  { concept: "Heart failure",           feature: 22460, label: "heart failure",                     n: 20, auroc: 0.89 },
  { concept: "GI bleeding / ulcer",     feature: 52256, label: "bleeding",                          n: 25, auroc: 0.84 },
  { concept: "Thrombosis / PE",         feature: 7435,  label: "thrombosis and embolism",           n: 14, auroc: 0.84 },
  { concept: "Cancer",                  feature: 54347, label: "carcinoma, sarcoma, glioblastoma…", n: 32, auroc: 0.80 },
  { concept: "Bowel obstruction",       feature: 19313, label: "hernia, bowel (noisy label)",       n: 27, auroc: 0.80 },
  { concept: "MI / atherosclerosis",    feature: 4514,  label: "MI, atherosclerosis",               n: null, auroc: 0.78 },
  { concept: "Anemia",                  feature: 33524, label: "anemia",                            n: null, auroc: 0.77 },
  { concept: "Trauma",                  feature: 60077, label: "trauma",                            n: null, auroc: 0.75 },
  { concept: "Urinary tract infection", feature: 16520, label: "urinary tract infection",           n: null, auroc: 0.71 },
  { concept: "Pneumonia",               feature: 15143, label: "pneumonia",                         n: null, auroc: 0.69 },
  { concept: "Kidney",                  feature: 23441, label: "kidney",                            n: null, auroc: 0.66 },
  { concept: "Appendicitis",            feature: 17663, label: "appendix or appendices",            n: null, auroc: 0.35 },
];

// J++ lens, cohorts of a stepwise run (cancer-related groups). Share of rounds where a cancer word
// is in the lens top-100 at the position just before the rank-1 hypothesis is written (leak-free read).
const LENS_TOP100 = {
  layers: ["L22", "L24", "L26", "L28"],
  groups: [
    { key: "neg",  name: "No cancer (control)",               rounds: 44, values: [9, 5, 2, 9] },
    { key: "pre",  name: "Cancer emerges later: before",      rounds: 16, values: [38, 19, 44, 50] },
    { key: "post", name: "Cancer emerges later: after",       rounds: 18, values: [78, 56, 67, 72] },
    { key: "pos",  name: "Cancer from round 1 (control)",     rounds: 61, values: [87, 77, 85, 98] },
  ],
};

// Lens AUROC (cancer vs. non-cancer hypotheses) by reading position along the hypothesis name.
const LENS_NAME_AUROC = {
  layers: ["L22", "L24", "L26", "L28"],
  positions: [
    { name: "Before the name",          values: [0.81, 0.82, 0.81, 0.80] },
    { name: "After 1st name token",     values: [0.76, 0.77, 0.77, 0.81] },
    { name: "Last name token",          values: [0.89, 0.89, 0.88, 0.87] },
    { name: "Best position in name",    values: [0.99, 0.98, 0.97, 0.98] },
  ],
};
