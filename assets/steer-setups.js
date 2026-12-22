// Pushes outside the block picker, same settings as the poster panels. Data: steer-setups-data.js.
// tot: key findings in each setting (22 Dec regrade); the stepwise totals differ because the agent asks for different tests.
(function () {
  const D = window.SV_DATA; if (!D) return;
  const $ = id => document.getElementById(id);
  const GREEN = "var(--sc-miss, #12a26f)", ORANGE = "var(--sc-unrel, #e2622d)", BLUE = "var(--accent)", GREY = "var(--muted)";
  const same = (n, v) => Array(n).fill(v);
  // both patient groups of one all-tests setting
  const two = (d, keys, tm = 31, tu = 31, nm = "Missed Group", nu = "Unrelated Group") => [
    { name: nm, color: GREEN, data: d.miss, keys, tot: same(keys.length, tm) }, { name: nu, color: ORANGE, data: d.unrel, keys, tot: same(keys.length, tu) }];
  const one = (name, color, d, keys, tot) => ({ name, color, data: d.miss, keys, tot });

  // ---- A: all tests at once
  SteerView($("sb-rev"), { def: 2, tabs: [{ x: ["no push", "−10%", "−20%", "−30%"], lines: two(D.rev, ["none", "L15_m10", "L15_m20", "L15_m30"], 46, 33, "Said cancer, wrongly", "Real cancer") }] });
  SteerView($("sb-ctl"), { tabs: [
    { label: "Blocks 15 + 16 together", x: ["no push", "15 + 16, 30% each"], lines: two(D.ctl, ["none", "L15_16_r30"]) },
    { label: "Random direction", x: ["no push", "random 1", "random 2", "random 3"], lines: two(D.ctl, ["none", "rnd1_L15_r30", "rnd2_L15_r30", "rnd3_L15_r30"]) }] });
  SteerView($("sae-view"), { def: 2, tabs: [
    { label: "Feature 49560", x: ["no push", "5.5%", "11%", "22%"], lines: two(D.sae, ["none_S", "f49560_a2", "f49560_a4", "f49560_a8"]) },
    { label: "Feature 54347 ('cancer' word)", x: ["no push", "22%", "33%"], lines: two(D.sae, ["none_S", "f54347_a8", "f54347_a12"]) },
    { label: "3 features at 11%", x: ["no push", "top 3", "3 random"], lines: two(D.sae, ["none_M", "eq_a4", "rnd3_a4"]) }] });

  // ---- S: stepwise, Missed Group
  const DOSE = ["no push", "10%", "20%", "30%"], SDOSE = ["no push", "5.5%", "11%", "22%"];
  SteerView($("sw-dose"), { ymax: .75, tabs: [{ x: DOSE, lines: [
    one("Round 2 only", GREEN, D.stepdose, ["none_d", "r2only_r10_d", "r2only_r20_d", "r2only_r30_d"], [40, 41, 46, 44]),
    one("Final round only", GREY, D.stepdose, ["none_d", "final_r10_d", "final_r20_d", "final_r30_d"], [40, 41, 41, 41])] }] });
  SteerView($("sw-chat"), { ymax: .75, tabs: [{ x: ["no push", "round 2 on", "all rounds"], lines: [one("Push size 30%", GREEN, D.chat, ["none", "full_r2", "full_r1"], [40, 44, 45])] }] });
  SteerView($("sae-sw"), { ymax: .75, tabs: [{ x: SDOSE, lines: [
    one("Round 1 only", BLUE, D.saesw, ["none_s11", "r1only_s05", "r1only_s11", "r1only_s22"], [40, 42, 41, 44]),
    one("Round 2 only", GREEN, D.saesw, ["none_s11", "r2only_s05", "r2only_s11", "r2only_s22"], [40, 43, 43, 40]),
    one("Final round only", GREY, D.saesw, ["none_s11", "final_s05", "final_s11", "final_s22"], [40, 40, 40, 40])] }] });
})();
