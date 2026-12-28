const form = document.getElementById("predict-form");
const button = document.getElementById("submit");
const results = document.getElementById("results");
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true; button.textContent = "ANALYSING MATCH...";
  try {
    const payload = Object.fromEntries(new FormData(form).entries());
    for (const k of ["homeScored","homeConceded","awayScored","awayConceded","homeForm","awayForm"]) payload[k] = Number(payload[k]);
    const response = await fetch("/api/predict", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Prediction failed.");
    document.getElementById("outcome").textContent = `Leading outcome: ${data.result} · Predicted score ${data.predictedScore}`;
    document.getElementById("probabilities").innerHTML = [
      ["HOME WIN",data.probabilities.home],["DRAW",data.probabilities.draw],["AWAY WIN",data.probabilities.away]
    ].map(([name,value])=>`<div class="prob"><strong>${value}%</strong><span>${name}</span></div>`).join("");
    document.getElementById("metrics").innerHTML = [
      ["OVER 2.5 GOALS",data.over25+"%"],["BOTH TEAMS TO SCORE",data.btts+"%"],["EXPECTED GOALS",`${data.expectedGoals.home} – ${data.expectedGoals.away}`]
    ].map(([name,value])=>`<div class="metric"><span>${name}</span><strong>${value}</strong></div>`).join("");
    document.getElementById("insight").textContent = data.insight;
    results.classList.remove("hidden"); results.scrollIntoView({behavior:"smooth",block:"start"});
  } catch (error) { alert(error.message); }
  finally { button.disabled = false; button.innerHTML = 'GENERATE MATCH ANALYSIS <span>→</span>'; }
});