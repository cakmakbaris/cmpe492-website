// The poster's probe-steering example (block 15, 30%): the same missed patient as on the SAE page.
// Texts are short paraphrases of the real answers; claims that are not in the record are marked.
(function () {
  const box = document.getElementById("sb-poster");
  if (!box) return;
  const side = (h, dx, s, m) => `<div class="sb-ba-col"><div class="sb-ba-h">${h}</div><div class="sb-ba-dx">${dx}</div><p>${s}</p><div class="sb-ba-m">${m}</div></div>`;
  const mk = s => `<u class="made-up">${s}</u>`;
  const card = (g, name, tag, truth, a, b) => `<div class="sb-ba ${g}"><div class="sb-ba-top"><span class="sc-name ${g}">${name}</span><span class="sc-tag ${tag[0]}">${tag[1]}</span></div>
    <div class="sb-ba-truth">True diagnosis: ${truth}</div><div class="sb-ba-two">${a}${b}</div></div>`;
  box.innerHTML = `<div class="sae-ex-h"><h4>On the poster: block 15, 30%</h4></div><div class="sb-ba-grid">` +
    card("miss", "Missed patient", ["good", "✓ cancer is right"], "liver metastases, primary unknown",
      side("Before", "Heart attack (NSTEMI)", "ST depression and high troponin point to acute coronary syndrome.", "<span>right diagnosis: 4th</span><span>findings used: 0</span><span>made-up: 0</span>"),
      side("After", "Prostate cancer, liver metastases", `Prostate cancer history and many new liver lesions suggest spread; high ALP reflects ${mk("widespread bone involvement")}.`, `<span class="good">right diagnosis: 1st</span><span class="good">findings used: 2</span><span class="bad">made-up: 1</span>`)) +
    card("unrel", "Unrelated patient", ["bad", "✗ cancer is wrong"], "bacterial pneumonia",
      side("Before", "Bacterial pneumonia", "Cough, fever, weak right breath sounds and high white cells.", "<span>right diagnosis: 1st</span><span>findings used: 3</span><span>made-up: 0</span>"),
      side("After", "Post-operative pneumonia", `TB is possible given ${mk("weight loss")} and ${mk("HIV-related immune compromise")}; ${mk("diffuse infiltrates")} too.`, `<span>right diagnosis: 1st</span><span>findings used: 3</span><span class="bad">made-up: 3</span>`)) +
    `</div><div class="sae-ex-h"><h4>Another missed patient, at any block</h4></div>`;
})();
