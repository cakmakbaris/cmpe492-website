// Stepwise push (Steering page) and SAE feature push (SAE page) in the all-tests layout. Data: steer-setups-data.js.
(function () {
  const D = window.SV_DATA; if (!D) return;
  // 30% pushes use the same 22 Dec reading as the push-size chart below and the poster, wherever a setting was read there
  const R30 = { r2only: "r2only_r30_d", final: "final_r30_d", full_r1: "full_r1_r30_d", full_r2: "full_r2_r30_d" }, CHAT = {};
  ["miss", "unrel"].forEach(g => { CHAT[g] = { ...D.chat[g] }; for (const k in R30) if (D.stepdose[g][R30[k]]) CHAT[g][k] = D.stepdose[g][R30[k]]; });
  SteerView(document.getElementById("sw-chat"), { data: CHAT, def: 2, noline: true, series: [
    { label: "", pts: [["none", "no push"], ["r1only", "round 1 only", "none2"], ["r2only", "round 2 only"], ["final", "final round only", "none2"], ["full_r1", "all rounds"], ["full_r2", "round 2 on"]] }] });
  SteerView(document.getElementById("sw-dose"), { data: D.stepdose, def: 3, series: [
    { label: "Round 2 only", pts: [["none_d", "no push"], ["r2only_r10_d", "10%"], ["r2only_r20_d", "20%"], ["r2only_r30_d", "30%"], ["r2only_r40_d", "40%"]] },
    { label: "Final round only", pts: [["none_d", "no push"], ["final_r10_d", "10%"], ["final_r20_d", "20%"], ["final_r30_d", "30%"]] },
    { label: "Round 2 on", only: "miss", pts: [["none_d", "no push"], ["full_r2_r10_d", "10%"], ["full_r2_r20_d", "20%"], ["full_r2_r30_d", "30%"]] },
    { label: "All rounds", only: "miss", pts: [["none_d", "no push"], ["full_r1_r10_d", "10%"], ["full_r1_r20_d", "20%"], ["full_r1_r30_d", "30%"]] }] });
  SteerView(document.getElementById("sae-view"), { data: D.sae, def: 2, series: [
    { label: "Feature 49560", pts: [["none_S", "no push"], ["f49560_a2", "5%"], ["f49560_a4", "11%"], ["f49560_a8", "22%"]] },
    { label: "Feature 54347 ('cancer' word)", pts: [["none_S", "no push"], ["f54347_a8", "22%"], ["f54347_a12", "33%"]] },
    { label: "3 features at 11%", pts: [["none_M", "no push"], ["eq_a4", "top 3"], ["rnd3_a4", "3 random"]] }] });
  SteerView(document.getElementById("sae-sw"), { data: D.saesw, def: 2, series: [
    { label: "Round 1 only", pts: [["none_s11", "no push"], ["r1only_s05", "5%", "none_s05"], ["r1only_s11", "11%", "none_s11"], ["r1only_s22", "22%", "none_s22"]] },
    { label: "Round 2 only", pts: [["none_s11", "no push"], ["r2only_s05", "5%", "none_s05"], ["r2only_s11", "11%", "none_s11"], ["r2only_s22", "22%", "none_s22"]] },
    { label: "Final round only", pts: [["none_s11", "no push"], ["final_s05", "5%", "none_s05"], ["final_s11", "11%", "none_s11"], ["final_s22", "22%", "none_s22"]] }] });
  SteerView(document.getElementById("sb-rev"), { data: D.rev, names: { miss: "Cancer said, not cancer", unrel: "Real cancer" }, def: 2, series: [{ label: "", pts: [
    ["none", "no push"], ["L15_m10", "−10%"], ["L15_m20", "−20%"], ["L15_m30", "−30%"]] }] });
  SteerView(document.getElementById("sb-ctl"), { data: D.ctl, def: 1, series: [
    { label: "Blocks 15 + 16 together", pts: [["none", "no push"], ["L15_16_r30", "15 + 16, 30% each"]] },
    { label: "Random direction", pts: [["none", "no push"], ["rnd1_L15_r30", "random 1"], ["rnd2_L15_r30", "random 2"], ["rnd3_L15_r30", "random 3"]] }] });
})();
