// Aggregate numbers only. No patient identifiers, no patient text.
// Labels are provisional, name-only, four-category (F/P/R/U); success = F or P.
// n = patients with an output (accuracy is on these); no_output = eligible patients (679) without any valid output.
// Order = display order: all-tests, all-tests + thinking, then the three stepwise variants.

const RUNS = {
  all_tests: { name: "All-tests", short: "All-tests", color: "var(--m-at)",
    n: 671, no_output: 8, top1: 392, top3: 495,
    top1_dist: { F: 201, P: 191, R: 171, U: 108 }, best3_dist: { F: 248, P: 247, R: 147, U: 29 } },
  thinking: { name: "All-tests + thinking", short: "Thinking", color: "var(--m-th)",
    n: 670, no_output: 9, top1: 380, top3: 499,
    top1_dist: { F: 171, P: 209, R: 205, U: 85 }, best3_dist: { F: 226, P: 273, R: 144, U: 27 } },
  stepwise: { name: "Stepwise · results only", short: "Results only", color: "var(--m-sw)",
    n: 674, no_output: 5, top1: 352, top3: 472,
    top1_dist: { F: 152, P: 200, R: 237, U: 85 }, best3_dist: { F: 205, P: 267, R: 171, U: 31 } },
  notes: { name: "Stepwise · results + notes", short: "Results + notes", color: "var(--m-sn)",
    n: 675, no_output: 4, top1: 385, top3: 526,
    top1_dist: { F: 195, P: 190, R: 211, U: 79 }, best3_dist: { F: 266, P: 260, R: 129, U: 20 } },
  chat: { name: "Stepwise · results + conversation", short: "Results + conversation", color: "var(--m-sc)",
    n: 675, no_output: 4, top1: 378, top3: 485,
    top1_dist: { F: 187, P: 191, R: 237, U: 60 }, best3_dist: { F: 254, P: 231, R: 177, U: 13 } },
};

// Paired comparison on the patients both runs share. Keys are "A__B" (A = "from", B = "to").
const PAIRS = {
  all_tests__thinking: { n: 670,
    top1: { both_ok: 310, fail_to_ok: 70, ok_to_fail: 82, both_fail: 208 },
    top3: { both_ok: 436, fail_to_ok: 63, ok_to_fail: 59, both_fail: 112 },
    matrix: { FF:124, FP:52, FR:21, FU:4, PF:24, PP:110, PR:47, PU:10, RF:11, RP:31, RR:107, RU:22, UF:12, UP:16, UR:30, UU:49 } },
  all_tests__stepwise: { n: 671,
    top1: { both_ok: 283, fail_to_ok: 66, ok_to_fail: 109, both_fail: 213 },
    top3: { both_ok: 401, fail_to_ok: 68, ok_to_fail: 94, both_fail: 108 },
    matrix: { FF:107, FP:59, FR:26, FU:9, PF:21, PP:96, PR:56, PU:18, RF:16, RP:29, RR:109, RU:17, UF:5, UP:16, UR:46, UU:41 } },
  all_tests__notes: { n: 667,
    top1: { both_ok: 295, fail_to_ok: 83, ok_to_fail: 94, both_fail: 195 },
    top3: { both_ok: 438, fail_to_ok: 81, ok_to_fail: 54, both_fail: 94 },
    matrix: { FF:126, FP:47, FR:20, FU:6, PF:33, PP:89, PR:54, PU:14, RF:20, RP:39, RR:96, RU:15, UF:9, UP:15, UR:41, UU:43 } },
  all_tests__chat: { n: 667,
    top1: { both_ok: 295, fail_to_ok: 76, ok_to_fail: 95, both_fail: 201 },
    top3: { both_ok: 410, fail_to_ok: 68, ok_to_fail: 82, both_fail: 107 },
    matrix: { FF:124, FP:48, FR:23, FU:6, PF:38, PP:85, PR:54, PU:12, RF:13, RP:37, RR:108, RU:13, UF:7, UP:19, UR:52, UU:28 } },
  thinking__stepwise: { n: 670,
    top1: { both_ok: 273, fail_to_ok: 75, ok_to_fail: 107, both_fail: 215 },
    top3: { both_ok: 410, fail_to_ok: 58, ok_to_fail: 89, both_fail: 113 },
    matrix: { FF:92, FP:39, FR:30, FU:10, PF:28, PP:114, PR:45, PU:22, RF:22, RP:33, RR:132, RU:18, UF:6, UP:14, UR:30, UU:35 } },
  thinking__notes: { n: 666,
    top1: { both_ok: 289, fail_to_ok: 89, ok_to_fail: 88, both_fail: 200 },
    top3: { both_ok: 442, fail_to_ok: 77, ok_to_fail: 54, both_fail: 93 },
    matrix: { FF:105, FP:32, FR:23, FU:10, PF:53, PP:99, PR:39, PU:16, RF:25, RP:48, RR:110, RU:21, UF:5, UP:11, UR:38, UU:31 } },
  thinking__chat: { n: 666,
    top1: { both_ok: 295, fail_to_ok: 76, ok_to_fail: 84, both_fail: 211 },
    top3: { both_ok: 417, fail_to_ok: 61, ok_to_fail: 80, both_fail: 108 },
    matrix: { FF:105, FP:35, FR:28, FU:3, PF:56, PP:99, PR:35, PU:18, RF:18, RP:45, RR:127, RU:14, UF:3, UP:10, UR:46, UU:24 } },
  stepwise__notes: { n: 670,
    top1: { both_ok: 270, fail_to_ok: 111, ok_to_fail: 80, both_fail: 209 },
    top3: { both_ok: 418, fail_to_ok: 104, ok_to_fail: 51, both_fail: 97 },
    matrix: { FF:101, FP:26, FR:17, FU:7, PF:50, PP:93, PR:45, PU:11, RF:36, RP:53, RR:116, RU:31, UF:4, UP:18, UR:33, UU:29 } },
  stepwise__chat: { n: 670,
    top1: { both_ok: 277, fail_to_ok: 97, ok_to_fail: 72, both_fail: 224 },
    top3: { both_ok: 400, fail_to_ok: 81, ok_to_fail: 69, both_fail: 120 },
    matrix: { FF:101, FP:23, FR:22, FU:6, PF:52, PP:101, PR:35, PU:9, RF:22, RP:49, RR:141, RU:24, UF:9, UP:17, UR:39, UU:20 } },
  notes__chat: { n: 671,
    top1: { both_ok: 308, fail_to_ok: 68, ok_to_fail: 76, both_fail: 219 },
    top3: { both_ok: 432, fail_to_ok: 50, ok_to_fail: 91, both_fail: 98 },
    matrix: { FF:127, FP:41, FR:22, FU:5, PF:36, PP:104, PR:42, PU:7, RF:17, RP:35, RR:136, RU:20, UF:6, UP:10, UR:36, UU:27 } },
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
