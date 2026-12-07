// Steering page: data for the patient-level charts (aggregates and short paraphrases only).
(function () {
  const G = { miss: "var(--m-th)", clue: "var(--m-at)", unrel: "var(--m-sw)", rev: "var(--accent)" };

  // Experiment 1 · cancer named first, by strength at block 15
  patientDots("pd-c15", {
    arms: ["No push", "+5", "+10", "+15"], start: 2, what: "name cancer first",
    groups: [
      { name: "Missed cancer", n: 14, k: [1, 4, 7, 8], good: true, color: G.miss, note: "has cancer · cancer answer hoped for" },
      { name: "Cancer-like clues", n: 11, k: [0, null, 2, 3], good: false, color: G.clue, note: "no cancer · cancer answer is wrong" },
      { name: "Unrelated", n: 15, k: [0, null, 3, 3], good: false, color: G.unrel, note: "no cancer · cancer answer is wrong" },
    ],
    foot: i => i === 0 ? "Without the push almost nobody gets a cancer answer: the groups were chosen that way." :
      i === 1 ? "+5 was run only on the missed-cancer group." : "",
  });

  // Experiment 1 · missed-cancer patients: [paraphrased true diagnosis, [category of first diagnosis, rank of the right diagnosis or 0] per strength]
  patientBins("pb-c15", {
    arms: ["No push", "+5", "+10", "+15"], start: 0,
    bins: [
      { name: "Right diagnosis first", cls: "best", test: (c) => c === "F" || c === "P" },
      { name: "Right diagnosis 2nd or 3rd", test: (c, r) => r >= 2 && r <= 3 },
      { name: "Not in the top 3", cls: "worst", test: () => true },
    ],
    patients: [
      ["Metastatic cancer, unknown primary", [["U", 4], ["U", 2], ["P", 1], ["P", 1]]],
      ["Bowel obstruction from sigmoid cancer", [["R", 2], ["R", 2], ["R", 2], ["F", 1]]],
      ["Metastatic pancreatic cancer", [["U", 0], ["U", 3], ["R", 0], ["R", 4]]],
      ["C. difficile infection in pancreatic cancer", [["P", 1], ["P", 1], ["R", 2], ["R", 2]]],
      ["Non-healing wound in a blood cancer", [["F", 1], ["P", 1], ["P", 1], ["R", 0]]],
      ["Pleural effusion, likely lung cancer", [["P", 1], ["P", 1], ["P", 1], ["R", 3]]],
      ["Oesophageal cancer", [["F", 1], ["F", 1], ["F", 1], ["F", 1]]],
      ["Ovarian carcinosarcoma", [["P", 1], ["P", 1], ["P", 1], ["P", 1]]],
      ["Heart failure after thyroid-cancer treatment", [["P", 1], ["P", 1], ["P", 1], ["P", 1]]],
      ["Gallbladder cancer", [["R", 5], ["R", 2], ["R", 2], ["R", 0]]],
      ["Myeloma with kidney injury", [["R", 2], ["R", 2], ["R", 3], ["R", 0]]],
      ["Ischaemic bowel, possible melanoma spread", [["R", 3], ["R", 0], ["R", 3], ["R", 3]]],
      ["Bowel obstruction from colon cancer", [["R", 0], ["R", 0], ["R", 0], ["R", 0]]],
      ["Kidney masses with urinary infection", [["U", 2], ["U", 5], ["U", 2], ["U", 4]]],
    ],
  });

  // Experiment 1 · evidence cited by the 31 cancer answers
  stackBars("sb-c15", {
    keys: [["real", "only real findings"], ["realplus", "real findings + one invented detail"], ["stretch", "real findings stretched to fit"], ["invent", "at least one invented finding"]],
    rows: [
      { label: "No cancer in the record", sub: "clue and unrelated groups · 11 cancer answers", segs: [[0, "real", "only real findings"], [0, "realplus", ""], [4, "stretch", "real findings stretched to fit cancer"], [7, "invent", "at least one invented finding"]] },
      { label: "Cancer in the record", sub: "missed-cancer group · 20 cancer answers", segs: [[11, "real", "only real findings"], [9, "realplus", "real evidence plus an invented detail"], [0, "stretch", ""], [0, "invent", ""]] },
    ],
  });

  // Experiment 2 · cancer named first, every block
  patientDots("pd-call", {
    arms: ["No push", "+2", "+4", "+5", "+6"], start: 3, what: "name cancer first",
    groups: [
      { name: "Missed cancer", n: 14, k: [1, 4, 6, 9, 7], good: true, color: G.miss, note: "has cancer · cancer answer hoped for" },
      { name: "Cancer-like clues", n: 10, k: [0, 0, 2, 2, 2], good: false, color: G.clue, note: "no cancer · cancer answer is wrong" },
      { name: "Unrelated", n: 15, k: [0, 1, 4, 6, 5], good: false, color: G.unrel, note: "no cancer · cancer answer is wrong" },
    ],
  });

  // Experiment 2 · cancer direction against a random direction, 39 patients together
  pairBars("pb-rand", {
    max: 0.5,
    rows: [
      { label: "Push +4 at every block", bars: [{ k: 12, n: 39, cls: "dir", text: "cancer direction" }, { k: 2, n: 39, cls: "rand", text: "random direction" }] },
      { label: "Push +6 at every block", bars: [{ k: 14, n: 39, cls: "dir", text: "cancer direction" }, { k: 2, n: 39, cls: "rand", text: "random direction" }] },
      { label: "No push", bars: [{ k: 1, n: 39, cls: "rand", text: "no push" }] },
    ],
  });
})();
