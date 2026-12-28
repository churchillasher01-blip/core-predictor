# CORE PREDICTOR

A Node.js football match analysis web app combining a transparent statistical baseline with optional AI explanations from Google Gemini and OpenAI.

## Run locally
1. Install Node.js 18 or newer.
2. Run `npm install`.
3. Run `npm start`.
4. Open `http://localhost:3000`.

## Deploy to Render
1. Upload all files and folders in this project to the root of your GitHub repository.
2. In Render, create a **New Web Service** and connect `churchillasher01-blip/core-predictor`.
3. Runtime: Node. Build command: `npm install`. Start command: `npm start`.
4. Add `GEMINI_API_KEY` and/or `OPENAI_API_KEY` under Render Environment to enable provider-generated explanations. Keep keys private; never put them in frontend files or GitHub.
5. Deploy. Health endpoint: `/api/health`.

## Current capabilities and limitations
- Statistical estimate based on manually entered goals-for, goals-against and recent-form points.
- Poisson goal model estimates 1X2 probabilities, most likely score, over/under 2.5 and both-teams-to-score.
- Optional Gemini or OpenAI explanation. If no API key is configured, a rule-based explanation is shown.
- This starter does **not** yet fetch live fixtures, historical results, team form or bookmaker odds. Football-data.org and The Odds API keys are listed as future integration points only.
- Predictions are estimates, not guarantees or betting advice. Validate the model against real historical data before relying on its performance.
