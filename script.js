'use strict';
/* PaisaPlan AI — natural-language expense parser + budget coach (all client-side) */

const CATEGORIES = {
  Food:      { icon:'🍔', color:'#ffb020', share:.30, words:['chai','coffee','khana','biryani','burger','pizza','lunch','dinner','breakfast','nashta','restaurant','food','snack','biscuit','doodh','milk','grocery','sabzi','fruit','anda','roti','karahi','nihari','halwa','juice','cold drink','cake'] },
  Transport: { icon:'🛺', color:'#38bdf8', share:.15, words:['petrol','diesel','rickshaw','rikshaw','uber','careem','indrive','bus','metro','taxi','fuel','toll','parking','bike','car service','oil change'] },
  Bills:     { icon:'🧾', color:'#b46bff', share:.25, words:['bijli','bill','gas','pani','water','internet','wifi','recharge','mobile','phone','rent','kiraya','maintenance','ptcl','electricity'] },
  Shopping:  { icon:'🛍️', color:'#ff5ca8', share:.12, words:['kapray','kapre','shirt','shoes','jootay','shopping','daraz','amazon','watch','bag','jeans','kurta','perfume','gift'] },
  Health:    { icon:'💊', color:'#2ee6a8', share:.06, words:['dawai','dawa','medicine','doctor','hospital','clinic','test','pharmacy','gym','vitamin'] },
  Fun:       { icon:'🎬', color:'#ff5c7a', share:.07, words:['netflix','spotify','movie','cinema','game','pubg','youtube premium','concert','trip','outing','ice cream'] },
  Education: { icon:'📚', color:'#facc15', share:.05, words:['course','book','kitab','fees','fee','udemy','coursera','tuition','exam','certificate','laptop course'] },
};
const FALLBACK = { icon:'✨', color:'#93a4c4', share:0 };

function categorise(text) {
  const t = ' ' + String(text).toLowerCase() + ' ';
  let best = 'Other', bestHits = 0;
  for (const [name, cat] of Object.entries(CATEGORIES)) {
    let hits = 0;
    for (const w of cat.words) if (t.includes(w)) hits += w.length; // longer keyword = stronger signal
    if (hits > bestHits) { bestHits = hits; best = name; }
  }
  return best;
}

/* Parse "biryani 650", "petrol 2,500", "rs 850 dawai", "chai 150 rupees" */
function parseExpense(raw) {
  if (!raw || !String(raw).trim()) return null;
  const text = String(raw).trim();
  const m = text.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k|hazar)?/i);
  if (!m) return null;
  let amount = parseFloat(m[1]);
  if (m[2]) amount *= 1000;
  if (!amount || amount <= 0) return null;
  let name = text.replace(/,/g, '')
    .replace(m[0], ' ')
    .replace(/\b(rs|pkr|rupees?|rupay|only)\b/gi, ' ')
    .replace(/\s+/g, ' ').trim();
  if (!name) name = 'expense';
  return { name, amount: Math.round(amount), category: categorise(name + ' ' + text) };
}

const SAMPLE = [
  ['kiraya (rent)', 22000, '01 Dec'], ['bijli bill', 8400, '03 Dec'], ['grocery', 6750, '04 Dec'],
  ['petrol', 2500, '05 Dec'], ['biryani lunch', 650, '06 Dec'], ['internet wifi', 3200, '07 Dec'],
  ['chai', 150, '08 Dec'], ['daraz shopping', 4200, '09 Dec'], ['rickshaw', 300, '10 Dec'],
  ['netflix', 1100, '11 Dec'], ['dawai', 850, '12 Dec'], ['udemy course', 1800, '13 Dec'],
  ['burger dinner', 1450, '15 Dec'], ['mobile recharge', 500, '16 Dec'], ['petrol', 2000, '18 Dec'],
  ['khana restaurant', 2300, '20 Dec'], ['shoes', 5500, '21 Dec'], ['chai', 200, '22 Dec'],
].map(([name, amount, date], i) => ({ id: i + 1, name, amount, date, category: categorise(name) }));

let txns = [...SAMPLE];
let nextId = SAMPLE.length + 1;
let budget = 70000;

const fmt = n => '₨' + Math.round(n).toLocaleString('en-PK');
const $ = id => document.getElementById(id);

function totals() {
  const total = txns.reduce((s, t) => s + t.amount, 0);
  const byCat = {};
  for (const t of txns) byCat[t.category] = (byCat[t.category] || 0) + t.amount;
  return { total, byCat };
}

function healthScore(total, byCat) {
  if (!total) return 100;
  const usedRatio = total / budget;
  let score = 100 - Math.max(0, (usedRatio - 0.55)) * 95;           // budget pressure
  const topShare = Math.max(...Object.values(byCat)) / total;
  if (topShare > 0.45) score -= (topShare - 0.45) * 40;              // one category dominates
  const funShare = ((byCat.Fun || 0) + (byCat.Shopping || 0)) / total;
  if (funShare > 0.22) score -= (funShare - 0.22) * 60;              // lifestyle creep
  return Math.max(5, Math.min(100, Math.round(score)));
}

function render() {
  const { total, byCat } = totals();
  const daysElapsed = 23, daysInMonth = 31;
  const dailyAvg = total / daysElapsed;
  const projected = dailyAvg * daysInMonth;
  const left = budget - total;
  const score = healthScore(total, byCat);

  $('budgetLabel').textContent = fmt(budget);
  $('healthScore').textContent = score;
  const ring = $('ringVal');
  ring.style.strokeDashoffset = 427 - (427 * score / 100);
  ring.style.stroke = score >= 70 ? '#2ee6a8' : score >= 45 ? '#ffb020' : '#ff5c7a';
  $('healthText').textContent = score >= 70
    ? 'Solid control. You are spending slower than your budget allows — keep the streak.'
    : score >= 45
      ? 'Watch it — a couple of categories are eating the budget faster than planned.'
      : 'Danger zone. At this pace the month ends well over budget. Cut the top leak below.';

  $('stats').innerHTML = [
    ['SPENT SO FAR', fmt(total), `${txns.length} transactions tracked`],
    ['BUDGET LEFT', fmt(Math.max(left, 0)), left >= 0 ? `${Math.round(left / budget * 100)}% of ${fmt(budget)} remaining` : `<span class="up">${fmt(-left)} over budget!</span>`],
    ['DAILY AVERAGE', fmt(dailyAvg), `over ${daysElapsed} days of December`],
    ['MONTH-END FORECAST', fmt(projected), projected <= budget ? `<span class="down">✓ within budget</span>` : `<span class="up">⚠ ${fmt(projected - budget)} over budget</span>`],
  ].map(([p, v, s]) => `<div class="stat"><p>${p}</p><strong>${v}</strong><small>${s}</small></div>`).join('');

  /* Donut */
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const R = 70, C = 2 * Math.PI * R;
  let offset = 0;
  $('donut').innerHTML = cats.map(([name, amt]) => {
    const frac = total ? amt / total : 0;
    const seg = `<circle cx="90" cy="90" r="${R}" fill="none" stroke="${(CATEGORIES[name] || FALLBACK).color}" stroke-width="26"
      stroke-dasharray="${Math.max(frac * C - 3, 0)} ${C}" stroke-dashoffset="${-offset * C}"/>`;
    offset += frac;
    return seg;
  }).join('') + `<text x="90" y="86" text-anchor="middle" fill="#eef3ff" font-size="19" font-weight="700" transform="rotate(90 90 90)">${fmt(total)}</text>
    <text x="90" y="106" text-anchor="middle" fill="#93a4c4" font-size="11" transform="rotate(90 90 90)">total spent</text>`;
  $('legend').innerHTML = cats.map(([name, amt]) =>
    `<li><span class="dot" style="background:${(CATEGORIES[name] || FALLBACK).color}"></span>${(CATEGORIES[name] || FALLBACK).icon} ${name}<b>${total ? Math.round(amt / total * 100) : 0}%</b></li>`).join('');

  /* Category budget bars */
  $('budgetBars').innerHTML = Object.entries(CATEGORIES).map(([name, cat]) => {
    const cap = budget * cat.share, spent = byCat[name] || 0;
    const pct = cap ? Math.min(spent / cap * 100, 100) : 0;
    const col = spent > cap ? '#ff5c7a' : pct > 80 ? '#ffb020' : cat.color;
    return `<div class="bar-row"><div class="bar-head"><span>${cat.icon} ${name}</span><span><b>${fmt(spent)}</b> / ${fmt(cap)}</span></div>
      <div class="bar"><i style="width:${pct}%;background:${col}"></i></div></div>`;
  }).join('');

  /* Coach insights */
  const insights = [];
  if (cats.length) {
    const [topName, topAmt] = cats[0];
    insights.push(['🔍', `Biggest leak: ${topName}`,
      `${fmt(topAmt)} — that's <b>${Math.round(topAmt / total * 100)}%</b> of everything you spent. Trimming it by just 20% saves <b>${fmt(topAmt * 0.2)}/month</b> (${fmt(topAmt * 0.2 * 12)}/year).`]);
  }
  const foodCount = txns.filter(t => t.category === 'Food').length;
  if (foodCount >= 3) insights.push(['🍔', 'Eating-out pattern spotted',
    `${foodCount} food transactions totalling <b>${fmt(byCat.Food || 0)}</b>. Two home-cooked days a week could keep roughly <b>${fmt((byCat.Food || 0) * 0.3)}</b> in your pocket.`]);
  insights.push(['📈', 'Month-end projection',
    `At ${fmt(dailyAvg)}/day you'll finish December near <b>${fmt(projected)}</b> — ${projected <= budget
      ? `<b>${fmt(budget - projected)} under</b> your ${fmt(budget)} budget. Move that surplus to savings on the 1st.`
      : `<b>${fmt(projected - budget)} over</b> budget. A daily cap of <b>${fmt(Math.max((budget - total) / (daysInMonth - daysElapsed), 0))}</b> for the rest of the month fixes it.`}`]);
  const small = txns.filter(t => t.amount <= 500);
  if (small.length >= 3) insights.push(['🪙', 'Small leaks add up',
    `${small.length} purchases under ₨500 already total <b>${fmt(small.reduce((s, t) => s + t.amount, 0))}</b>. Chai and rickshaw money is real money.`]);
  $('insights').innerHTML = insights.map(([ic, h, p]) =>
    `<div class="insight"><span class="ic">${ic}</span><div><h4>${h}</h4><p>${p}</p></div></div>`).join('');

  /* Transactions */
  $('txnCount').textContent = txns.length;
  $('txnList').innerHTML = [...txns].reverse().map(t => {
    const cat = CATEGORIES[t.category] || FALLBACK;
    return `<li><span class="txn-ic" style="background:${cat.color}22">${cat.icon}</span>
      <div><div class="t-name">${t.name}</div><div class="t-meta">${t.category} · ${t.date}</div></div>
      <span class="t-amt">${fmt(t.amount)}</span>
      <button class="del" data-del="${t.id}" title="Remove">✕</button></li>`;
  }).join('') || '<li style="color:var(--muted)">No expenses yet — add your first one above.</li>';

  updateGoal();
}

function updateGoal() {
  const save = +$('saveRange').value;
  $('saveLabel').textContent = fmt(save);
  const months = Math.ceil(100000 / save);
  $('goalOut').innerHTML = `Saving <b>${fmt(save)}/month</b> builds your ₨100,000 emergency fund in <b>${months} months</b>${months <= 9 ? ' — under a year. That is a real safety net. 🛡️' : '. Bump it a little and watch the timeline shrink.'}`;
}

function addExpense(raw) {
  const parsed = parseExpense(raw);
  if (!parsed) { $('toast').textContent = '⚠ Add an amount too — e.g. "chai 150".'; return false; }
  txns.push({ id: nextId++, date: '23 Dec', ...parsed });
  $('toast').textContent = `✓ ${parsed.name} — ${fmt(parsed.amount)} filed under ${parsed.category}. Coach updated.`;
  render();
  return true;
}

if (typeof document !== 'undefined') {
  $('addForm').addEventListener('submit', e => {
    e.preventDefault();
    if (addExpense($('expenseInput').value)) $('expenseInput').value = '';
  });
  document.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => addExpense(c.dataset.add)));
  $('txnList').addEventListener('click', e => {
    const id = e.target.dataset && e.target.dataset.del;
    if (id) { txns = txns.filter(t => t.id !== +id); render(); }
  });
  $('budgetRange').addEventListener('input', e => { budget = +e.target.value; render(); });
  $('saveRange').addEventListener('input', updateGoal);
  $('sampleBtn').addEventListener('click', () => {
    txns = [...SAMPLE]; nextId = SAMPLE.length + 1;
    $('toast').textContent = '↺ Sample month reloaded — 18 transactions.';
    render();
  });
  $('exportBtn').addEventListener('click', () => {
    const csv = 'name,amount_pkr,category,date\n' + txns.map(t => `"${t.name}",${t.amount},${t.category},${t.date}`).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'paisaplan-expenses.csv'; a.click();
    URL.revokeObjectURL(a.href);
  });
  render();
}

if (typeof module !== 'undefined') module.exports = { parseExpense, categorise, healthScore, SAMPLE };
