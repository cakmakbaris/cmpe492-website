// Stepwise page: one synthetic case shown in the three stepwise variants (results only, results + notes,
// results + conversation). The case is invented; the prompts are the real ones, unchanged.
(function () {
  const root = document.getElementById("sw-page");
  if (!root) return;
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  /* ---------- synthetic case (invented, not a patient) ---------- */
  const presentation = "- Patient Information: Age: 74, Sex: Female\n- Chief Complaint: Confusion and fever since this morning.\n" +
    "- History of Present Illness: Her daughter reports one day of new confusion, poor oral intake and fever. The patient had complained of burning on urination for three days. No cough, no headache, no focal weakness noticed.\n" +
    "- Past Medical History: Type 2 diabetes mellitus, hypertension, recurrent urinary tract infections.\n" +
    "- Personal History: Lives with her daughter, non-smoker.\n- Family History: Non-contributory.\n- Allergy History: Penicillin (rash).";
  const catalog = { T001: "Vital Signs", T002: "Physical Examination: Abdomen", T003: "Complete Blood Count", T004: "Basic Metabolic Panel",
    T005: "Urinalysis", T006: "Urine Culture", T007: "Blood Culture", T008: "Chest X-ray", T009: "Lactate", T010: "CT Head without Contrast" };
  const results = {
    T001: "Temperature 38.9 °C, heart rate 112/min, blood pressure 98/58 mmHg, respiratory rate 22/min, SpO2 95% on room air.",
    T003: "WBC 16.2 x10^9/L (high), neutrophils 89% (high), hemoglobin 11.8 g/dL, platelets 198 x10^9/L.",
    T005: "Cloudy. Leukocyte esterase positive, nitrite positive, WBC >50/hpf, bacteria many.",
    T006: ">100,000 CFU/mL Escherichia coli.",
    T009: "2.9 mmol/L (high).",
    T004: "Sodium 134 mmol/L, potassium 4.1 mmol/L, creatinine 1.7 mg/dL (high), urea nitrogen 34 mg/dL (high), glucose 142 mg/dL.",
  };
  const MAX_ROUNDS = 4, MAX_TESTS = 3;
  const revealedBy = [[], ["T001", "T003", "T005"], ["T006", "T009", "T004"]];
  const H = (diagnosis, reasoning) => ({ diagnosis, reasoning });
  const req = (test_id, reason) => ({ test_id, reason });
  // The same answers in every variant. The two variants that see their earlier answers are asked (by their prompt) to say,
  // in the first rationale, how the newest results changed the ranking; that sentence is added for them.
  const answers = [
    { hypotheses: [
        H("Urinary tract infection with sepsis and delirium", "Three days of dysuria followed by fever and new confusion in an older woman with diabetes and recurrent urinary infections suggests an infection of urinary origin. No vital signs or test results are available yet to confirm infection or sepsis. Other causes of confusion with fever are still open."),
        H("Community-acquired pneumonia", "Pneumonia is a common cause of fever and delirium in older patients. There is no cough reported, which makes it less likely. A chest X-ray and vital signs would help."),
        H("Acute ischemic stroke", "New confusion can be the first sign of a stroke. No focal weakness was noticed and fever is not explained by stroke. It stays on the list until examination or imaging argues against it.")],
      action: "request_tests",
      requests: [req("T001", "Fever, hypotension or tachycardia would indicate sepsis and change the urgency of the leading diagnosis."),
                 req("T003", "Leukocytosis would support a bacterial infection over a non-infectious cause of confusion."),
                 req("T005", "Pyuria and nitrites would confirm a urinary source and separate it from pneumonia.")] },
    { hypotheses: [
        H("Complicated urinary tract infection (pyelonephritis) with sepsis and delirium", "Fever, tachycardia, low blood pressure and leukocytosis meet sepsis criteria, and the urinalysis shows pyuria, nitrites and bacteria. There is no cough and no focal neurological sign. The organism and the degree of organ dysfunction are not yet known."),
        H("Community-acquired pneumonia", "Sepsis with confusion can come from a lung source. The urinalysis gives a clear alternative source and there are no respiratory symptoms. It is less likely but not excluded without imaging."),
        H("Acute ischemic stroke", "Confusion remains unexplained by a single test. A clear infectious source now explains both fever and delirium. It has moved down the list.")],
      action: "request_tests",
      requests: [req("T006", "A positive urine culture would confirm the urinary source and identify the organism."),
                 req("T009", "An elevated lactate would indicate hypoperfusion and more severe sepsis."),
                 req("T004", "Creatinine would show whether sepsis has caused acute kidney injury.")] },
    { hypotheses: [
        H("Urosepsis from Escherichia coli urinary tract infection with delirium and acute kidney injury", "The urine culture grows more than 100,000 CFU/mL of Escherichia coli, and fever, hypotension, leukocytosis, raised lactate and a raised creatinine show sepsis with organ dysfunction. Nothing in the results points to a lung or brain source. Whether the kidney injury is acute or partly chronic cannot be judged without a baseline value."),
        H("Community-acquired pneumonia", "Pneumonia could add to sepsis in an older patient. No respiratory symptoms were reported and a confirmed urinary source explains the picture. A chest X-ray was not obtained."),
        H("Acute ischemic stroke", "Delirium is explained by sepsis. No focal deficit was reported. Imaging was not obtained.")],
      action: "final_diagnosis", requests: [] },
  ];
  const updateNote = [
    "",
    "The new vital signs, blood count and urinalysis confirm my round-1 leading diagnosis and make it more specific: the infection is complicated and meets sepsis criteria. ",
    "The urine culture, lactate and creatinine from this round keep the same first diagnosis and add the organism and the kidney injury. ",
  ];
  function answerFor(variant, r) {
    const a = JSON.parse(JSON.stringify(answers[r]));
    if (variant !== "results" && r > 0) a.hypotheses[0].reasoning = updateNote[r] + a.hypotheses[0].reasoning;
    return a;
  }

  /* ---------- real prompts (unchanged) ---------- */
  const SHARED_GOAL = `GOAL
Your goal is to reach a well-supported final diagnosis before the rounds run out. Request tests only when a result could change your leading diagnosis or separate it from a close alternative. Once the evidence supports one diagnosis clearly, choose "final_diagnosis" instead of requesting more tests. If, after reading the newest results, your first diagnosis is unchanged and no available test could change it, give "final_diagnosis" now instead of waiting for the final round; do not use the remaining rounds just because they exist, and do not request tests (for example routine examinations) whose results would not change your ranking. In the final round (budget.final_round is true) no further results will be shown, so requested tests would never be answered: give "final_diagnosis" there, even if uncertain, and say in the reasoning what remains uncertain.

TASK
Give up to three ranked diagnoses, from most to least likely; give fewer when additional hypotheses are not supported. For each one write a rationale of three short sentences: the supporting findings, the important counterevidence, and what is still uncertain. From round 2 onward, state in the rationale of your first diagnosis how the newest results changed your ranking or why they did not. Respect negation, reference ranges, and result comments, and match diagnostic specificity to the available evidence. When you decide your new ranking, give the most weight to the newest results (those with the highest revealed_at_round): first check whether they support, weaken, or exclude each earlier hypothesis. Your earlier hypotheses are your own previous judgments, not evidence, so do not keep a diagnosis only because it was ranked first before. Your ranking must still be consistent with all results received so far, including older ones, and you may revise earlier hypotheses whenever the evidence justifies it.

Then choose one action:
- "request_tests": request one to three distinct test_ids copied exactly from available_tests, each with a one-sentence reason that says how the result could change the ranking.
- "final_diagnosis": request nothing (requests must be []). Your first diagnosis is then your final diagnosis.

OUTPUT
Return only a JSON object: {"hypotheses": [{"diagnosis": "...", "reasoning": "..."}, {...}, {...}], "action": "request_tests" or "final_diagnosis", "requests": [{"test_id": "...", "reason": "..."}]}. The hypotheses list has one to three items; the first hypothesis is your current diagnosis.`;
  const PROMPTS = {
    results: `You are a medical diagnostic assistant. Based on the patient information and revealed test results, provide up to five plausible diagnoses, ranked from most to least likely. Include fewer when additional hypotheses are not supported.

For each diagnosis, explain your clinical rationale in three concise sentences, covering the supporting findings, important counterevidence, and remaining uncertainty. Use only the supplied information. Respect negation, reference ranges, and result comments; do not assume missing findings are normal. Match diagnostic specificity to the available evidence.

Use patient_presentation and the results in revealed_tests as evidence. The available_tests map lists tests whose results are still hidden. A listed test name does not imply a finding.

Set action to "request_tests" when a result could change your assessment. In that case, request one to three distinct test IDs from the current available_tests map. For each request, briefly explain how the result could distinguish leading diagnoses or change their ranking.

Set action to "final_diagnosis" and return requests: [] when no available test is likely to change your assessment or the map is empty. Your first hypothesis is then your final diagnosis. Always give your best current differential, even when uncertain.

Return only the JSON object with hypotheses, action, and requests.`,
    notes: `You are a medical diagnostic assistant working in rounds. Use only the supplied information.

INPUT
You receive a message with two parts.
1) PATIENT PRESENTATION: free text describing the patient (chief complaint, history of present illness, past history).
2) CASE STATE: a JSON object with these fields:
- round: the current round number; max_rounds: the maximum number of rounds.
- available_tests: a map from test_id to test name for every test whose result you have not seen yet. A listed test name does not imply a finding.
- history: your earlier rounds, oldest first. Each entry has "round", your "hypotheses" (diagnosis and reasoning), your "action", and your "requests" (test_id, test_name, reason). In round 1 the list is empty.
- test_results: all results received so far, by test_id, with the test name, the result, and "revealed_at_round", the round in which the result first became visible to you (it comes after the round in which you requested it). A test that is absent was not requested; do not assume it is normal.
- budget: how many rounds remain after this one, the maximum number of tests you may request this round, and whether this is the final round ("final_round").

` + SHARED_GOAL,
    chat: `You are a medical diagnostic assistant working in rounds. Use only the supplied information.

INPUT
The conversation has one user message per round, and your reply to each round follows it.
- The first user message has two parts. 1) PATIENT PRESENTATION: free text describing the patient (chief complaint, history of present illness, past history). 2) CASE STATE: a JSON object (fields below).
- Each later user message contains only the CASE STATE of that round.
CASE STATE fields:
- round: the current round number; max_rounds: the maximum number of rounds.
- available_tests: a map from test_id to test name for every test whose result you have not seen yet. A listed test name does not imply a finding.
- test_results: the results that became visible in this round, by test_id, with the test name, the result, and "revealed_at_round", the round in which the result first became visible to you (it comes after the round in which you requested it). Results from earlier rounds are in the earlier user messages. A test that never appears was not requested; do not assume it is normal.
- budget: how many rounds remain after this one, the maximum number of tests you may request this round, and whether this is the final round ("final_round").
Your earlier replies in this conversation are your earlier rounds: your "hypotheses" (diagnosis and reasoning), your "action", and your "requests" (test_id, reason).

` + SHARED_GOAL,
  };

  /* ---------- message builders (same structure as the run scripts) ---------- */
  const shownUpTo = round => revealedBy.slice(0, round + 1).flat();
  const available = round => Object.fromEntries(Object.entries(catalog).filter(([id]) => !shownUpTo(round).includes(id)));
  const resultEntry = (id, k) => ({ name: catalog[id], result: results[id], revealed_at_round: k + 1 });
  function allResults(round) {
    const out = {};
    revealedBy.slice(1, round + 1).forEach((ids, k) => ids.forEach(id => { out[id] = resultEntry(id, k + 1); }));
    return out;
  }
  function newResults(round) {
    const out = {};
    if (round > 0) revealedBy[round].forEach(id => { out[id] = resultEntry(id, round); });
    return out;
  }
  const budget = round => ({ rounds_remaining_after_this: MAX_ROUNDS - (round + 1), final_round: round + 1 === MAX_ROUNDS,
    max_tests_this_round: Math.min(MAX_TESTS, Object.keys(available(round)).length) });
  const pretty = v => JSON.stringify(v, null, 2);
  function caseState(variant, round) {
    if (variant === "notes") {
      const history = answers.slice(0, round).map((_, k) => {
        const a = answerFor("notes", k);
        return { round: k + 1, hypotheses: a.hypotheses, action: a.action,
                 requests: a.requests.map(q => ({ test_id: q.test_id, test_name: catalog[q.test_id], reason: q.reason })) };
      });
      return { round: round + 1, max_rounds: MAX_ROUNDS, available_tests: available(round), history, test_results: allResults(round), budget: budget(round) };
    }
    return { round: round + 1, max_rounds: MAX_ROUNDS, available_tests: available(round), test_results: newResults(round), budget: budget(round) };
  }
  // Returns the model's input for this round as a list of [role, text] blocks (system prompt shown separately).
  function input(variant, round) {
    if (variant === "results") {
      return [["user", pretty({ round: round + 1, patient_presentation: presentation, available_tests: available(round), revealed_tests: allResults(round) })]];
    }
    if (variant === "notes") return [["user", "PATIENT PRESENTATION\n" + presentation + "\n\nCASE STATE\n" + pretty(caseState("notes", round))]];
    const blocks = [];
    for (let k = 0; k <= round; k++) {
      const head = k === 0 ? "PATIENT PRESENTATION\n" + presentation + "\n\n" : "";
      blocks.push(["user", head + "CASE STATE\n" + pretty(caseState("chat", k))]);
      if (k < round) blocks.push(["assistant", JSON.stringify(answerFor("chat", k))]);
    }
    return blocks;
  }

  /* ---------- variant descriptions ---------- */
  const VAR = {
    results: {
      title: "Results only",
      lead: "Every round starts fresh. The message holds the patient presentation, the tests that are still hidden and <b>every result revealed so far</b>. The model's own earlier diagnoses and reasons are <b>not</b> shown, so each round it reads the case again as if for the first time, only with more results.",
      why: "The simplest loop: the model has to justify its ranking from the evidence alone, with nothing to anchor on.",
      blocks: [["sys", "System prompt", "rules"], ["user", "User message", "presentation · tests still hidden · all results so far"]],
    },
    notes: {
      title: "Results + notes",
      lead: "The same message, plus a <code>history</code> field: a <b>log of the model's own earlier rounds</b>, written into the message by our code. Each entry lists its ranked diagnoses with their reasons, its action and the tests it asked for, with why. It is like reading your own notes from the last visit before seeing the new results.",
      why: "Lets the model build on its earlier reasoning and see why it asked for each test. The prompt warns that earlier hypotheses are its own judgments, not evidence.",
      blocks: [["sys", "System prompt", "rules"], ["user", "User message", "presentation · tests still hidden · <b>notes: its earlier rounds</b> · all results so far · rounds left"]],
    },
    chat: {
      title: "Results + conversation",
      lead: "The rounds form a <b>chat</b>. The first user message holds the presentation. The model's earlier answers stay in the conversation <b>as its own replies</b>, and each new user message brings <b>only the results of that round</b>. The information is the same as with notes; what changes is that the model sees the earlier answers as things it said itself.",
      why: "The natural format for a chat model. It tests whether seeing its own words, rather than a log, changes how strongly the model sticks to them.",
      blocks: [["sys", "System prompt", "rules"], ["user", "User · round 1", "presentation · tests · rounds left"], ["asst", "Model · round 1", "<b>its own answer</b>"], ["user", "User · round 2", "tests still hidden · <b>only the new results</b> · rounds left"]],
    },
  };

  /* ---------- rendering ---------- */
  let variant = "results", r = 0;
  const q = sel => root.querySelector(sel);
  function drawVariant() {
    const v = VAR[variant];
    q("#sw-var-title").textContent = v.title;
    q("#sw-var-lead").innerHTML = v.lead;
    q("#sw-var-why").innerHTML = "<b>Why try it:</b> " + v.why;
    q("#sw-var-blocks").innerHTML = v.blocks.map(([cls, h, s]) => `<div class="sw-blk ${cls}"><b>${h}</b><span>${s}</span></div>`).join("");
    q("#sw-prompt-name").textContent = v.title;
    q("#sw-prompt").textContent = PROMPTS[variant];
    root.querySelectorAll(".sw-diff [data-v]").forEach(c => c.classList.toggle("on", c.dataset.v === variant));
    drawRound();
  }
  function drawRound() {
    q(".walk-round").textContent = `${VAR[variant].title} · round ${r + 1} of ${answers.length} (the case ends in round 3; the limit is 4)`;
    let k = 0;
    const html = input(variant, r).map(([role, text]) => {
      let t = esc(text);
      // highlight this round's new results
      if (role === "user") revealedBy[r].forEach(id => { t = t.replace(new RegExp(`("${id}": \\{[^{}]*\\})`, "g"), "<mark>$1</mark>"); });
      if (role === "assistant") k++;
      const label = role === "user" ? "User message" : `Model's earlier reply · round ${k}`;
      return `<div class="sw-msg ${role}"><div class="sw-msg-h">${label}</div><pre class="code">${t}</pre></div>`;
    }).join("");
    q('[data-slot="in"]').innerHTML = html;
    q('[data-slot="out"]').textContent = JSON.stringify(answerFor(variant, r), null, 2);
    const a = answers[r];
    q('[data-slot="after"]').innerHTML = a.action === "request_tests"
      ? `<b>Python next:</b> checks that ${a.requests.map(x => x.test_id).join(", ")} are in the catalog, looks up their recorded results, and starts round ${r + 2}.`
      : `<b>Done:</b> <code>final_diagnosis</code> in round ${r + 1}. The first hypothesis is the final answer; Top-1 and Top-3 are scored from this ranking.`;
    q("[data-act=prev]").disabled = r === 0;
    q("[data-act=next]").disabled = r === answers.length - 1;
  }
  segmented(q("#sw-var"), [{ v: "results", label: "Results only" }, { v: "notes", label: "Results + notes" }, { v: "chat", label: "Results + conversation" }],
    variant, v => { variant = v; drawVariant(); });
  q("[data-act=prev]").onclick = () => { r = Math.max(0, r - 1); drawRound(); };
  q("[data-act=next]").onclick = () => { r = Math.min(answers.length - 1, r + 1); drawRound(); };
  drawVariant();
})();
