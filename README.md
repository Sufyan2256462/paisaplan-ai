# PaisaPlan AI — Smart Expense Coach

Day 6 of building in public by [Muhammad Sufyan](https://github.com/Sufyan2256462).

Type expenses the way you'd say them — `chai 150`, `petrol 2,500`, `bijli bill 8,400` —
in English or Roman Urdu. PaisaPlan AI parses the amount, auto-categorises the expense
(food, transport, bills, shopping, health, fun, education), and a built-in AI coach
shows your money health score, category budget bars, month-end forecast, biggest
spending leak and a savings-goal planner. Everything runs in the browser; no data
leaves your device.

## Features
- Natural-language expense entry (English + Roman Urdu keywords, `2.5k` / `hazar` support)
- Sample month pre-loaded so the dashboard is alive instantly
- Money health score (0–100) with budget-pressure, concentration and lifestyle signals
- SVG donut chart + per-category budget bars with over-budget warnings
- AI coach insights: biggest leak, eating-out pattern, projection, small-leak total
- Savings goal planner (slider → months to ₨100,000)
- Adjustable monthly budget, delete transactions, CSV export

## Run locally
Open `index.html` in any browser — no build step, no dependencies.

## Tech
Vanilla HTML/CSS/JavaScript. Parser and scoring logic are unit-testable via Node
(`module.exports` guard in `script.js`).
