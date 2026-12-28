const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
function poisson(k, lambda) {
  let p = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) p *= lambda / i;
  return p;
}
function scoreProb(h, a, lh, la) { return poisson(h, lh) * poisson(a, la); }

function predict(input) {
  const home = String(input.home || "Home team").trim().slice(0, 60);
  const away = String(input.away || "Away team").trim().slice(0, 60);
  const nums = ["homeScored","homeConceded","awayScored","awayConceded","homeForm","awayForm"];
  for (const key of nums) {
    if (!Number.isFinite(Number(input[key]))) throw new Error("Please enter valid team statistics.");
  }
  const hs = clamp(Number(input.homeScored), 0, 5);
  const hc = clamp(Number(input.homeConceded), 0, 5);
  const as = clamp(Number(input.awayScored), 0, 5);
  const ac = clamp(Number(input.awayConceded), 0, 5);
  const hf = clamp(Number(input.homeForm), 0, 15);
  const af = clamp(Number(input.awayForm), 0, 15);

  // Transparent baseline: recent attack/defence rates, form and a modest home advantage.
  const homeLambda = clamp((hs * 0.55 + ac * 0.45) * (1 + (hf-af)/100) + 0.18, 0.15, 4.2);
  const awayLambda = clamp((as * 0.55 + hc * 0.45) * (1 + (af-hf)/100), 0.15, 4.2);
  let pHome = 0, pDraw = 0, pAway = 0, best = {p:0, score:"1-1"};
  let over25 = 0, btts = 0;
  for (let h=0; h<=8; h++) for (let a=0; a<=8; a++) {
    const p = scoreProb(h,a,homeLambda,awayLambda);
    if (h>a) pHome += p; else if (h===a) pDraw += p; else pAway += p;
    if (h+a>=3) over25 += p;
    if (h>0 && a>0) btts += p;
    if (p>best.p) best = {p, score:`${h}-${a}`};
  }
  const total = pHome+pDraw+pAway;
  pHome/=total; pDraw/=total; pAway/=total;
  const round = x => Math.round(x*100);
  const result = pHome>=pDraw && pHome>=pAway ? `${home} win` : pAway>=pDraw ? `${away} win` : "Draw";
  return {
    home, away, probabilities: {home:round(pHome), draw:round(pDraw), away:round(pAway)},
    predictedScore: best.score, over25: round(over25), btts: round(btts),
    expectedGoals: {home:Number(homeLambda.toFixed(2)), away:Number(awayLambda.toFixed(2))},
    result, method: "Statistical baseline (Poisson goals + recent form + home advantage)"
  };
}

async function aiInsight(prediction, input) {
  const prompt = `You are a cautious football analyst. Explain this statistical forecast in 3-5 concise sentences. Do not claim certainty, invent injuries, lineups, live data, or facts not supplied. Mention that this is an estimate. Match: ${prediction.home} vs ${prediction.away}. Forecast: ${JSON.stringify(prediction)}. User notes: ${String(input.notes || "None").slice(0,500)}`;
  try {
    if (process.env.GEMINI_API_KEY) {
      const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
      const r = await fetch(url, {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({contents:[{parts:[{text:prompt}]}]})});
      const data = await r.json();
      if (r.ok) return data.candidates?.[0]?.content?.parts?.map(p=>p.text).join("\n") || "AI explanation was unavailable.";
    }
    if (process.env.OPENAI_API_KEY) {
      const r = await fetch("https://api.openai.com/v1/chat/completions", {
        method:"POST", headers:{"Content-Type":"application/json","Authorization":`Bearer ${process.env.OPENAI_API_KEY}`},
        body:JSON.stringify({model:process.env.OPENAI_MODEL || "gpt-4o-mini",messages:[{role:"user",content:prompt}],temperature:0.3})
      });
      const data = await r.json();
      if (r.ok) return data.choices?.[0]?.message?.content || "AI explanation was unavailable.";
    }
  } catch (e) { console.error("AI provider error:", e.message); }
  return `The statistical model gives ${prediction.result.toLowerCase()} as the leading outcome, with a projected score of ${prediction.predictedScore}. Estimated goals are ${prediction.expectedGoals.home} for ${prediction.home} and ${prediction.expectedGoals.away} for ${prediction.away}. These estimates are based only on the team figures entered; form, lineups, injuries and match conditions can change the outlook. Add a Gemini or OpenAI API key in Render to enable an AI-generated explanation.`;
}

app.get("/api/health", (_req,res)=>res.json({ok:true, app:"CORE PREDICTOR"}));
app.post("/api/predict", async (req,res) => {
  try {
    const prediction = predict(req.body || {});
    const insight = await aiInsight(prediction, req.body || {});
    res.json({...prediction, insight});
  } catch (e) { res.status(400).json({error:e.message || "Could not generate prediction."}); }
});

app.listen(PORT, ()=>console.log(`CORE PREDICTOR running on port ${PORT}`));