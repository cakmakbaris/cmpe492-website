// Stepwise push (Steering page) and SAE feature push (SAE page) in the all-tests layout. Data: steer-setups-data.js.
(function () {
  const D = window.SV_DATA; if (!D) return;
  SteerView(document.getElementById("sw-chat"), { data: D.chat, series: [{ label: "", pts: [
    ["none", "no push"], ["r2only", "round 2 only"], ["full_r2", "round 2 on"], ["full_r1", "every round"]] }] });
  SteerView(document.getElementById("sae-view"), { data: D.sae, def: 2, series: [
    { label: "Feature 49560", pts: [["none_S", "no push"], ["f49560_a2", "5%"], ["f49560_a4", "11%"], ["f49560_a8", "22%"]] },
    { label: "Feature 54347 ('cancer' word)", pts: [["none_S", "no push"], ["f54347_a8", "22%"], ["f54347_a12", "33%"]] },
    { label: "3 features at 11%", pts: [["none_M", "no push"], ["eq_a4", "top 3"], ["rnd3_a4", "3 random"]] }] });
})();
