/* Fuel & Lift — single-page app. All data stays in this browser (localStorage). */
'use strict';
(function () {
  const D = window.APP_DATA;
  const KEY = 'fuel-lift-v1';
  const MEALS = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const PHASES = {
    cut: { label: 'Cut', sub: 'lose fat', delta: -500, rate: [-1.0, -0.5], rateText: '−0.5 to −1.0 lb a week' },
    maintain: { label: 'Maintain', sub: 'hold weight', delta: 0, rate: [-0.25, 0.25], rateText: 'within ±0.25 lb a week' },
    bulk: { label: 'Bulk', sub: 'lean gain', delta: 250, rate: [0.25, 0.5], rateText: '+0.25 to +0.5 lb a week' }
  };
  const FOOD = {}; D.foods.forEach(f => { FOOD[f.id] = f; });
  const EX = {}; D.exercises.forEach(x => { EX[x.id] = x; });
  const SCHEDULE = {}; Object.keys(D.days).forEach(k => { SCHEDULE[D.days[k].dow] = k; });

  /* ---------- utils ---------- */
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => iso(new Date());
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const monday = s => { const d = parse(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
  const fmtD = s => { const d = parse(s); return MON[d.getMonth()] + ' ' + d.getDate(); };
  const fmtDW = s => { const d = parse(s); return WD[d.getDay()] + ', ' + MON[d.getMonth()] + ' ' + d.getDate(); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const r1 = n => Math.round(n * 10) / 10;
  const fx = n => (Math.round(n * 10) / 10).toString();
  const sign = x => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x).toFixed(1);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clock = ms => {
    const t = Math.max(0, Math.round(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
    return (h ? h + ':' + pad(m) : m) + ':' + pad(s);
  };
  const hm = min => { min = Math.round(min); return Math.floor(min / 60) + ' h ' + pad(min % 60); };
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;

  const IC = {
    plus: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    back: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    chev: '<svg class="ico chev" viewBox="0 0 24 24" aria-hidden="true" style="width:18px;height:18px;color:#9AA6B2"><path d="M6 9l6 6 6-6"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:18px;height:18px;fill:currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
    x: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    clock: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/></svg>',
    up: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" style="width:18px;height:18px;flex:0 0 auto"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    search: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" style="width:18px;height:18px;color:#9AA6B2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
  };

  /* ---------- state ---------- */
  function fresh() {
    return {
      v: 1,
      goal: { phase: 'bulk', kcal: 2600, maint: 2350, weeks: 12, start: today() },
      log: {}, weights: {}, meals: [], recipeWeek: 'A', shop: {},
      lifts: {}, misses: {}, sessions: [], active: null
    };
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 1) return Object.assign(fresh(), s);
    } catch (e) { /* fall through */ }
    return fresh();
  }
  let S = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { toast('Could not save — storage is full or blocked.'); }
  }
  // UI-only state, not saved
  const U = {
    food: { q: '', cat: 'all' }, addMeal: null,
    builder: null, rec: { tab: 'recipes', open: null },
    prog: { tab: 'weight', sel: null }, wk: { open: null, summary: null },
    planOpen: null, stats: { metric: 'volume', sel: 7 },
    sheet: null, restBuzzed: false
  };

  /* ---------- nutrition helpers ---------- */
  function macrosOf(ing) { // {foodId: grams}
    const t = [0, 0, 0, 0];
    Object.keys(ing).forEach(k => { const f = FOOD[k]; if (f) f.per.forEach((v, j) => { t[j] += v * ing[k] / 100; }); });
    return t;
  }
  function mealMacros(m) {
    const ing = {}; m.items.forEach(it => { ing[it.foodId] = (ing[it.foodId] || 0) + (+it.g || 0); });
    const t = macrosOf(ing), sv = Math.max(1, +m.servings || 1);
    return t.map(v => v / sv);
  }
  function allRecipes() { return D.recipes.A.concat(D.recipes.B); }
  function item(key) {
    const [type, id] = key.split(':');
    if (type === 'f') { const f = FOOD[id]; return f && { key, name: f.name, unit: 'g', per: f.per, src: 'USDA', food: f, cat: f.cat }; }
    if (type === 'r') { const r = allRecipes().find(x => x.id === id); return r && { key, name: r.name, unit: 'serving', per: macrosOf(r.ing), src: 'Recipe', cat: 'recipe', meal: r.meal }; }
    if (type === 'm') { const m = S.meals.find(x => x.id === id); return m && { key, name: m.name, unit: 'serving', per: mealMacros(m), src: 'My meal', cat: 'meal' }; }
    return null;
  }
  function allItems() {
    return D.foods.map(f => item('f:' + f.id))
      .concat(allRecipes().map(r => item('r:' + r.id)))
      .concat(S.meals.map(m => item('m:' + m.id)));
  }
  function scaled(it, amount) {
    const m = it.unit === 'g' ? amount / 100 : amount;
    return it.per.map(v => v * m);
  }
  function dayLog(d) {
    if (!S.log[d]) S.log[d] = { Breakfast: [], Lunch: [], Snack: [], Dinner: [] };
    return S.log[d];
  }
  function dayTotals(d) {
    const L = S.log[d], t = { kcal: 0, p: 0, c: 0, f: 0 };
    if (!L) return t;
    MEALS.forEach(m => (L[m] || []).forEach(e => { t.kcal += e.kcal; t.p += e.p; t.c += e.c; t.f += e.f; }));
    return t;
  }
  function addEntry(d, meal, it, amount) {
    const [kcal, p, c, f] = scaled(it, amount);
    dayLog(d)[meal].push({ id: uid(), name: it.name, amount, unit: it.unit, kcal: Math.round(kcal), p: r1(p), c: r1(c), f: r1(f) });
    save();
  }
  function defaultMeal() {
    if (U.addMeal) return U.addMeal;
    const h = new Date().getHours() + new Date().getMinutes() / 60;
    return h < 10.5 ? 'Breakfast' : h < 14.5 ? 'Lunch' : h < 17 ? 'Snack' : 'Dinner';
  }
  function amountLabel(it, amount) {
    if (it.unit === 'serving') return amount + (amount === 1 ? ' serving' : ' servings');
    let s = amount + ' g';
    if (it.food && it.food.each) { const n = r1(amount / it.food.each); s += ' (about ' + n + ' ' + it.food.unit + (n === 1 ? '' : 's') + ')'; }
    return s;
  }

  /* ---------- weight helpers ---------- */
  function wEntries() { return Object.keys(S.weights).sort().map(d => ({ d, w: S.weights[d] })); }
  function latestWeight() { const e = wEntries(); return e.length ? e[e.length - 1].w : null; }
  function targets() {
    const kcal = S.goal.kcal, bw = latestWeight() || 180;
    const p = Math.round(bw / 5) * 5, f = Math.round(kcal * 0.25 / 9), c = Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4));
    return { kcal, p, c, f };
  }
  function weekGroups() {
    const g = {};
    wEntries().forEach(e => { const k = monday(e.d); (g[k] = g[k] || []).push(e.w); });
    return Object.keys(g).sort().map(k => ({ mon: k, vals: g[k], avg: r1(avg(g[k])) }));
  }
  function rateTag(change, current) {
    const ph = PHASES[S.goal.phase];
    let tag, color;
    if (change < ph.rate[0]) { tag = 'Below target'; color = 'var(--warn)'; }
    else if (change > ph.rate[1]) { tag = 'Above target'; color = 'var(--warn)'; }
    else { tag = 'On track'; color = 'var(--good)'; }
    return { tag: tag + (current ? ' so far' : ''), color };
  }

  /* ---------- workout helpers ---------- */
  function curW(id) { return S.lifts[id] != null ? S.lifts[id] : EX[id].start; }
  function wLabel(x, w) { if (!x.start && !w) return 'bodyweight'; return (x.added ? '+' : '') + w + ' lb' + (x.perDb ? ' each' : ''); }
  function scheme(x) { return x.sets + ' × ' + (x.lo === x.hi ? x.lo : x.lo + '–' + x.hi) + (x.perSide ? ' each leg' : ''); }
  function sessionVolume(s) {
    let v = 0;
    s.ex.forEach(e => e.sets.forEach(st => { if (st.done) v += (e.w || 0) * st.reps * (EX[e.id] && EX[e.id].perDb ? 2 : 1); }));
    return Math.round(v);
  }
  function verdict(e) {
    const x = EX[e.id], all = e.sets.every(s => s.done), reps = e.sets.map(s => s.reps);
    if (!x.start && !e.w) {
      if (!all) return { text: 'Bodyweight: at ' + x.hi + ' reps on every set, hold a light dumbbell between your feet next time.', up: false };
      return reps.every(r => r >= x.hi) ? { text: 'Every set hit ' + x.hi + '. Next time: hold a light dumbbell between your feet.', up: true } : { text: 'Next time: beat today’s reps.', up: false };
    }
    if (!all) return { text: 'Hit ' + x.hi + ' reps on every set and the app adds ' + x.inc + ' lb next session.', up: false };
    if (reps.every(r => r >= x.hi)) return { text: 'Every set hit ' + x.hi + ' reps. Next session: ' + (e.w + x.inc) + ' lb (+' + x.inc + ').', up: true, next: e.w + x.inc };
    if (reps.every(r => r >= x.lo)) return { text: 'Stay at ' + e.w + ' lb next time and push for ' + x.hi + ' reps on every set.', up: false };
    const missesAfter = (S.misses[e.id] || 0) + 1;
    return { text: 'A set fell under ' + x.lo + ' reps. ' + (missesAfter >= 2 ? 'Second time in a row, so next session drops to ' + Math.max(0, e.w - x.inc) + ' lb.' : 'Stay at ' + e.w + ' lb; if it happens again, it drops to ' + Math.max(0, e.w - x.inc) + ' lb.'), up: false };
  }
  function startSession(day) {
    const now = Date.now();
    S.active = {
      day, date: today(), startedAt: now, restEnd: 0,
      ex: D.days[day].ex.map(id => ({ id, w: curW(id), startAt: null, endAt: null, sets: Array.from({ length: EX[id].sets }, () => ({ reps: EX[id].hi, done: false, at: null })) }))
    };
    U.wk.open = 0; U.wk.summary = null; S.active.ex[0].startAt = now;
    save(); wake(true);
  }
  function finishSession() {
    const a = S.active, now = Date.now(), ups = [];
    a.ex.forEach(e => {
      const x = EX[e.id], all = e.sets.every(s => s.done);
      if (!e.sets.some(s => s.done)) return;
      if (!all || (!x.start && !e.w)) { S.lifts[e.id] = e.w; return; }
      const reps = e.sets.map(s => s.reps);
      if (reps.every(r => r >= x.hi)) { S.lifts[e.id] = e.w + x.inc; S.misses[e.id] = 0; ups.push({ id: e.id, from: e.w, to: e.w + x.inc }); }
      else if (reps.some(r => r < x.lo)) {
        S.misses[e.id] = (S.misses[e.id] || 0) + 1;
        if (S.misses[e.id] >= 2) { S.lifts[e.id] = Math.max(0, e.w - x.inc); S.misses[e.id] = 0; } else S.lifts[e.id] = e.w;
      } else { S.lifts[e.id] = e.w; S.misses[e.id] = 0; }
    });
    const rec = { id: uid(), day: a.day, date: a.date, startedAt: a.startedAt, finishedAt: now, ex: a.ex.map(e => ({ id: e.id, w: e.w, startAt: e.startAt, endAt: e.endAt, sets: e.sets.map(s => ({ reps: s.reps, done: s.done })) })) };
    rec.volume = sessionVolume(rec); rec.ups = ups;
    S.sessions.push(rec); S.active = null; U.wk.summary = rec.id; U.wk.open = null;
    save(); wake(false);
  }

  /* ---------- small view helpers ---------- */
  const tag = src => '<span class="tag ' + (src === 'Recipe' ? 'recipe' : src === 'My meal' ? 'meal' : 'usda') + '">' + esc(src) + '</span>';
  const back = (href, label) => '<a href="' + href + '" class="icon-btn" aria-label="' + esc(label) + '" style="background:transparent;margin-left:-12px">' + IC.back + '</a>';
  const seg = (items, on, act) => '<div class="seg">' + items.map(([id, label]) => '<button data-act="' + act + '" data-v="' + id + '" class="' + (on === id ? 'on' : '') + '">' + esc(label) + '</button>').join('') + '</div>';
  const wseg = on => '<div class="seg">' + [['workout', 'Today'], ['plan', 'Plan'], ['stats', 'Stats']].map(([r, l]) => '<a href="#/' + r + '" class="' + (on === r ? 'on' : '') + '">' + l + '</a>').join('') + '</div>';
  const macroRow = (p, c, f) => 'P ' + fx(p) + ' · C ' + fx(c) + ' · F ' + fx(f);

  /* ---------- TODAY ---------- */
  function vToday() {
    const t = today(), tot = dayTotals(t), g = targets(), L = S.log[t] || {};
    const left = g.kcal - Math.round(tot.kcal), circ = 2 * Math.PI * 58, frac = Math.min(1, tot.kcal / g.kcal);
    const ph = PHASES[S.goal.phase];
    const mac = [['Protein', tot.p, g.p, 'var(--p)'], ['Carbs', tot.c, g.c, 'var(--c)'], ['Fat', tot.f, g.f, 'var(--f)']];
    let h = '<header class="between"><div><div class="small muted b">' + fmtDW(t) + '</div><h1>Today</h1></div>' +
      '<a href="#/progress" data-act="goGoal" class="chip on" style="height:44px;display:flex;align-items:center;text-decoration:none">' + ph.label + ' · ' + g.kcal.toLocaleString() + ' kcal</a></header>';
    h += '<section class="card row" style="gap:18px"><div class="ring-wrap"><svg viewBox="0 0 132 132" aria-hidden="true"><circle cx="66" cy="66" r="58" fill="none" stroke="#222B36" stroke-width="10"/>' + (frac > 0 ? '<circle cx="66" cy="66" r="58" fill="none" stroke="' + (left < 0 ? '#F5B046' : '#3D9BFF') + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (circ * frac).toFixed(1) + ' ' + circ.toFixed(1) + '"/>' : '') + '</svg>' +
      '<div class="ring-center"><div class="num">' + Math.abs(left).toLocaleString() + '</div><div class="small muted">' + (left < 0 ? 'kcal over' : 'kcal left') + '</div></div></div>' +
      '<div class="col grow" style="gap:10px"><div class="between"><span class="muted small">Goal</span><b>' + g.kcal.toLocaleString() + '</b></div><div class="between"><span class="muted small">Eaten</span><b>' + Math.round(tot.kcal).toLocaleString() + '</b></div><div class="sep"></div><div class="small muted">Goal − food. Change it in Progress.</div></div></section>';
    h += '<section class="card grid3">' + mac.map(([n, v, gl, col]) => '<div class="col" style="gap:6px"><div class="small muted b">' + n + '</div><div class="b">' + Math.round(v) + '<span class="small muted" style="font-weight:500"> / ' + gl + ' g</span></div><div class="bar"><i style="width:' + Math.min(100, v / gl * 100).toFixed(0) + '%;background:' + col + '"></i></div></div>').join('') + '</section>';

    // weight card
    const E = wEntries(), todayW = S.weights[t], prevE = E.filter(e => e.d < t), prev = prevE.length ? prevE[prevE.length - 1] : null;
    const shownW = todayW != null ? todayW : (prev ? prev.w : '');
    let vs = '';
    if (todayW != null && prev) { const d = r1(todayW - prev.w); vs = '<div class="small b" style="color:' + (d >= 0 ? '#7DBBFF' : 'var(--warn)') + '">' + sign(d) + ' lb vs ' + (prev.d === addDays(t, -1) ? 'yesterday' : fmtD(prev.d)) + '</div>'; }
    else if (todayW == null) vs = '<div class="small muted">Not logged yet today</div>';
    const last = E.slice(-8), diffs = [];
    for (let i = 1; i < last.length; i++) diffs.push({ d: last[i].d, v: r1(last[i].w - last[i - 1].w) });
    const G = weekGroups(), thisMon = monday(t);
    const cur = G.find(x => x.mon === thisMon), prevG = G.filter(x => x.mon < thisMon).pop();
    h += '<div class="between" style="margin-top:4px"><h2>Weight</h2><a class="link" href="#/progress">See progress</a></div>';
    h += '<section class="card col" style="gap:12px"><div class="row"><div class="grow"><label class="small muted b" for="w-today">This morning (lb)</label>' +
      '<input id="w-today" class="input" type="number" inputmode="decimal" step="0.1" min="50" max="700" value="' + esc(shownW) + '" placeholder="e.g. 182.4" style="height:46px;font-size:20px;font-weight:700;margin-top:4px"></div>' +
      '<button class="btn sm" data-act="saveWeightToday" style="align-self:flex-end;height:46px">' + (todayW != null ? 'Update' : 'Save') + '</button></div>' + vs;
    if (diffs.length) {
      const mx = Math.max(0.6, ...diffs.map(x => Math.abs(x.v)));
      h += '<div class="bars" style="height:56px"><div class="zero" style="top:28px"></div>' + diffs.map(x => { const hh = Math.max(3, Math.round(Math.abs(x.v) / mx * 24)); return '<button tabindex="-1" aria-hidden="true" style="height:56px"><i style="top:' + (x.v >= 0 ? 28 - hh : 28) + 'px;height:' + hh + 'px;background:' + (x.v >= 0 ? 'var(--p)' : 'var(--warn)') + '"></i></button>'; }).join('') + '</div>' +
        '<div class="axis">' + diffs.map(x => '<span>' + WD[parse(x.d).getDay()].slice(0, 2) + '</span>').join('') + '</div>';
    }
    if (cur && prevG) { const c = r1(cur.avg - prevG.avg), rt = rateTag(c, true); h += '<div class="between small" style="border-top:1px solid var(--line);padding-top:10px"><span class="muted">This week vs last: <b style="color:#7DBBFF">' + sign(c) + ' lb</b></span><span class="b" style="color:' + rt.color + '">' + rt.tag + '</span></div>'; }
    h += '</section>';

    // meals
    h += '<div class="between" style="margin-top:4px"><h2>Meals</h2><a class="link" href="#/meals">My meals</a></div><div class="col" style="gap:8px">';
    MEALS.forEach(m => {
      const es = L[m] || [], k = es.reduce((s, e) => s + e.kcal, 0);
      h += '<section class="card meal-card col" style="gap:6px"><div class="row"><div class="grow"><div class="b">' + m + '</div>' + (es.length ? '' : '<div class="small muted">Nothing logged yet</div>') + '</div>' +
        '<div class="b" style="color:var(--soft);white-space:nowrap">' + (k ? k + ' kcal' : '') + '</div><button class="icon-btn" style="color:#7DBBFF" data-act="addTo" data-meal="' + m + '" aria-label="Add food to ' + m + '">' + IC.plus + '</button></div>';
      es.forEach(e => {
        h += '<div class="food-line"><span class="grow ellipsis">' + esc(e.name) + ' <span class="muted">· ' + esc(e.unit === 'g' ? e.amount + ' g' : e.amount + ' srv') + '</span></span><span>' + e.kcal + '</span><button class="x" data-act="rmEntry" data-meal="' + m + '" data-id="' + e.id + '" aria-label="Remove ' + esc(e.name) + '">' + IC.x + '</button></div>';
      });
      h += '</section>';
    });
    h += '</div>';

    // workout card
    const sched = SCHEDULE[new Date().getDay()], doneToday = S.sessions.filter(s => s.date === t);
    h += '<h2 style="margin-top:4px">Today’s workout</h2>';
    if (S.active) h += '<section class="card blue row"><div class="grow"><div class="kicker">In progress</div><div class="b" style="font-size:17px;margin-top:2px">' + D.days[S.active.day].name + '</div></div><a class="btn sm" href="#/workout">Resume</a></section>';
    else if (doneToday.length) { const s = doneToday[doneToday.length - 1]; h += '<section class="card green row"><div class="grow"><div class="kicker" style="color:#8FE6BC">Done</div><div class="b" style="font-size:17px;margin-top:2px">' + D.days[s.day].name + '</div><div class="small" style="color:#BFE8D4">' + clock(s.finishedAt - s.startedAt) + ' · ' + s.volume.toLocaleString() + ' lb lifted</div></div><a class="btn sm ghost" href="#/stats">Stats</a></section>'; }
    else if (sched) h += '<section class="card blue row"><div class="grow"><div class="kicker">' + WD[new Date().getDay()] + '</div><div class="b" style="font-size:17px;margin-top:2px">' + D.days[sched].name + '</div><div class="small" style="color:var(--blue-text)">' + D.days[sched].ex.length + ' exercises · about 60 min</div></div><button class="btn sm" data-act="start" data-day="' + sched + '">Start</button></section>';
    else h += '<section class="card row"><div class="grow"><div class="b">Rest day</div><div class="small muted">Recover, walk, eat your protein.</div></div><a class="btn sm ghost" href="#/plan">Plan</a></section>';
    return h;
  }

  /* ---------- FOOD ---------- */
  function foodResults() {
    const q = U.food.q.trim().toLowerCase().split(/\s+/).filter(Boolean), cat = U.food.cat;
    const list = allItems().filter(it => it && (cat === 'all' || it.cat === cat) && q.every(w => it.name.toLowerCase().includes(w)));
    if (!list.length) return '<div class="empty">Nothing on your list matches. Add new foods to <code>js/data.js</code>, or build a custom meal.</div>';
    return list.map(it => '<button class="list-btn" data-act="openAdd" data-key="' + it.key + '"><div class="grow"><div class="b">' + esc(it.name) + '</div><div class="small muted" style="margin-top:2px">' + (it.unit === 'g' ? 'per 100 g' : 'per serving') + ' · ' + macroRow(it.per[1], it.per[2], it.per[3]) + '</div><div style="margin-top:6px">' + tag(it.src) + '</div></div><div style="text-align:right"><div class="b" style="font-size:16px">' + Math.round(it.per[0]) + '</div><div class="tiny muted">kcal</div></div></button>').join('');
  }
  function vFood() {
    const cats = [['all', 'All'], ['protein', 'Protein'], ['carbs', 'Carbs'], ['fruit', 'Fruit'], ['recipe', 'Recipes'], ['meal', 'My meals']];
    let h = '<header class="row">' + back('#/today', 'Back to Today') + '<h1 style="font-size:24px">Add food' + (U.addMeal ? ' <span class="muted" style="font-size:16px;font-weight:600">to ' + U.addMeal + '</span>' : '') + '</h1></header>';
    h += '<label class="search">' + IC.search + '<span class="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Search foods</span><input id="food-q" data-in="foodQ" value="' + esc(U.food.q) + '" placeholder="Search your foods and recipes" autocomplete="off"></label>';
    h += '<div class="chips">' + cats.map(([id, l]) => '<button class="chip ' + (U.food.cat === id ? 'on' : '') + '" data-act="foodCat" data-v="' + id + '">' + l + '</button>').join('') + '</div>';
    h += '<div id="food-results" class="col" style="gap:8px">' + foodResults() + '</div>';
    h += '<a class="btn ghost block" href="#/meals" style="border:1px dashed #3A4757;background:transparent;color:#7DBBFF">' + IC.plus + ' Create a custom meal</a>';
    return h;
  }

  /* ---------- MY MEALS (custom meal builder) ---------- */
  function newBuilder() { return { id: null, name: '', servings: 1, items: [{ foodId: 'chicken', g: 150 }, { foodId: 'brownrice', g: 180 }, { foodId: 'broccoli', g: 100 }] }; }
  function builderTotals() {
    const b = U.builder, ing = {}; b.items.forEach(it => { ing[it.foodId] = (ing[it.foodId] || 0) + (+it.g || 0); });
    const t = macrosOf(ing), sv = Math.max(1, +b.servings || 1), ps = t.map(v => v / sv);
    const ep = ps[1] * 4, ec = ps[2] * 4, ef = ps[3] * 9, et = ep + ec + ef || 1, pc = e => Math.round(e / et * 100);
    return '<div class="between"><div><span class="num">' + Math.round(ps[0]) + '</span><span class="muted"> kcal per serving</span></div><span class="small muted">' + Math.round(t[0]) + ' kcal total</span></div>' +
      '<div style="display:flex;height:10px;border-radius:99px;overflow:hidden;gap:2px;margin:10px 0"><i style="width:' + pc(ep) + '%;background:var(--p)"></i><i style="width:' + pc(ec) + '%;background:var(--c)"></i><i style="width:' + pc(ef) + '%;background:var(--f)"></i></div>' +
      '<div class="grid3"><div><div class="small b" style="color:var(--p)">Protein ' + pc(ep) + '%</div><div class="b">' + Math.round(ps[1]) + ' g</div></div><div><div class="small b" style="color:var(--c)">Carbs ' + pc(ec) + '%</div><div class="b">' + Math.round(ps[2]) + ' g</div></div><div><div class="small b" style="color:var(--f)">Fat ' + pc(ef) + '%</div><div class="b">' + Math.round(ps[3]) + ' g</div></div></div>';
  }
  function vMeals() {
    if (!U.builder) U.builder = newBuilder();
    const b = U.builder;
    let h = '<header class="row">' + back('#/food', 'Back to food') + '<h1 style="font-size:24px">My meals</h1></header>';
    if (S.meals.length) {
      h += '<div class="col" style="gap:8px">' + S.meals.map(m => { const mm = mealMacros(m); return '<section class="card tight row"><div class="grow"><div class="b">' + esc(m.name) + '</div><div class="small muted">' + Math.round(mm[0]) + ' kcal · ' + macroRow(mm[1], mm[2], mm[3]) + ' per serving</div></div><button class="btn sm" data-act="openAdd" data-key="m:' + m.id + '">Log</button><button class="icon-btn" data-act="editMeal" data-id="' + m.id + '" aria-label="Edit ' + esc(m.name) + '"><svg class="ico" viewBox="0 0 24 24" style="width:18px;height:18px"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button></section>'; }).join('') + '</div>';
    } else h += '<div class="card small muted">Meals you save here show up in Food search under “My meals”.</div>';
    h += '<h2 style="margin-top:6px">' + (b.id ? 'Edit meal' : 'New custom meal') + '</h2>';
    h += '<div class="row"><label class="field grow"><span>Meal name</span><input class="input" data-in="bName" value="' + esc(b.name) + '" placeholder="e.g. Chicken brown rice bowl"></label><label class="field" style="width:96px"><span>Servings</span><input class="input" type="number" inputmode="numeric" min="1" step="1" data-in="bServ" value="' + esc(b.servings) + '"></label></div>';
    h += '<section class="card" id="b-totals">' + builderTotals() + '</section>';
    h += '<div class="col" style="gap:8px">' + b.items.map((it, i) => '<div class="card tight row" style="gap:8px"><select class="input grow" style="height:44px;font-size:14px" data-ch="bFood" data-i="' + i + '" aria-label="Ingredient ' + (i + 1) + '">' + D.foods.map(f => '<option value="' + f.id + '"' + (f.id === it.foodId ? ' selected' : '') + '>' + esc(f.name) + '</option>').join('') + '</select><input class="input" style="width:84px;height:44px;text-align:center" type="number" inputmode="numeric" min="0" step="5" data-in="bG" data-i="' + i + '" value="' + esc(it.g) + '" aria-label="Grams"><span class="small muted">g</span><button class="icon-btn" data-act="bRm" data-i="' + i + '" aria-label="Remove ingredient">' + IC.x + '</button></div>').join('') + '</div>';
    h += '<button class="btn ghost block" data-act="bAdd" style="border:1px dashed #3A4757;background:transparent;color:#7DBBFF">' + IC.plus + ' Add ingredient</button>';
    h += '<button class="btn block" data-act="bSave">' + (b.id ? 'Save changes' : 'Save meal') + '</button>';
    if (b.id) h += '<div class="grid2"><button class="btn ghost" data-act="bNew">Start a new meal</button><button class="btn danger" data-act="bDel">Delete meal</button></div>';
    return h;
  }

  /* ---------- RECIPES ---------- */
  function vRecipes() {
    const wk = S.recipeWeek, list = D.recipes[wk], g = targets();
    if (!U.rec.open || !list.some(r => r.id === U.rec.open)) U.rec.open = list[0].id;
    const day = list.reduce((a, r) => { const m = macrosOf(r.ing); a[0] += m[0]; a[1] += m[1]; return a; }, [0, 0]);
    let h = '<header><div class="small muted b">Cook Sunday · covers Monday to Thursday</div><h1>Weekly prep</h1></header>';
    h += seg([['A', 'Week A'], ['B', 'Week B']], wk, 'recWeek');
    h += '<section class="card blue col" style="gap:4px"><div class="kicker">One day of prepped food</div><div class="row" style="gap:16px;align-items:baseline"><div><span class="num">' + Math.round(day[0]).toLocaleString() + '</span><span class="small" style="color:var(--blue-text)"> kcal</span></div><div><span class="num">' + Math.round(day[1]) + '</span><span class="small" style="color:var(--blue-text)"> g protein</span></div></div><div class="small" style="color:var(--blue-text)">' + (g.kcal - day[0] >= 0 ? 'Leaves about ' + Math.round(g.kcal - day[0]).toLocaleString() + ' kcal of your ' + g.kcal.toLocaleString() + ' goal for extra fruit.' : 'About ' + Math.round(day[0] - g.kcal).toLocaleString() + ' kcal over your ' + g.kcal.toLocaleString() + ' goal.') + '</div></section>';
    h += '<div class="chips">' + [['recipes', 'Recipes'], ['shop', 'Shopping list']].map(([id, l]) => '<button class="chip ' + (U.rec.tab === id ? 'on' : '') + '" data-act="recTab" data-v="' + id + '">' + l + '</button>').join('') + '</div>';
    const tagC = { Breakfast: 'var(--warn)', Lunch: '#7DBBFF', Dinner: 'var(--f)', Snack: 'var(--good)' };
    if (U.rec.tab === 'recipes') {
      h += '<div class="col" style="gap:8px">' + list.map(r => {
        const m = macrosOf(r.ing), open = U.rec.open === r.id;
        let s = '<div class="acc ' + (open ? 'open' : '') + '"><button class="acc-head" data-act="recOpen" data-id="' + r.id + '" aria-expanded="' + open + '"><div class="grow"><div class="tiny b" style="letter-spacing:.4px;color:' + tagC[r.meal] + '">' + r.meal.toUpperCase() + ' · ' + r.serv + ' SERVINGS</div><div class="b" style="margin-top:3px">' + esc(r.name) + '</div><div class="small muted" style="margin-top:2px">' + Math.round(m[0]) + ' kcal · ' + macroRow(Math.round(m[1]), Math.round(m[2]), Math.round(m[3])) + ' per serving</div></div>' + IC.chev + '</button>';
        if (open) {
          s += '<div class="acc-body"><div class="inner col" style="gap:6px">' + Object.keys(r.ing).map(k => { const f = FOOD[k], g1 = r.ing[k], tot = g1 * r.serv; const amt = f.each ? Math.round(g1 / f.each) + ' ' + f.unit + 's each · ' + Math.round(tot / f.each) + ' total' : g1 + ' g each · ' + tot + ' g total'; return '<div class="between small"><span>' + esc(f.name) + '</span><span class="muted" style="white-space:nowrap">' + amt + '</span></div>'; }).join('') + '</div>';
          s += '<ol class="steps">' + r.steps.map(st => '<li>' + esc(st) + '</li>').join('') + '</ol>';
          s += '<button class="btn sm block" data-act="logRecipe" data-id="' + r.id + '">Log 1 serving to ' + r.meal + '</button></div>';
        }
        return s + '</div>';
      }).join('') + '</div><div class="small muted">Meat is weighed raw and rice cooked. Spices and cooking spray aren’t counted.</div>';
    } else {
      const tot = {}; list.forEach(r => Object.keys(r.ing).forEach(k => { tot[k] = (tot[k] || 0) + r.ing[k] * r.serv; }));
      h += '<div class="between"><span class="small muted">Everything for Week ' + wk + ', 4 servings of each recipe.</span><button class="link" data-act="shopClear">Uncheck all</button></div><div class="col" style="gap:6px">';
      D.foods.filter(f => tot[f.id]).forEach(f => {
        const gm = tot[f.id], on = !!S.shop[wk + ':' + f.id];
        const amt = f.each ? Math.round(gm / f.each) + ' ' + f.unit + 's' : (gm >= 450 ? (gm / 453.6).toFixed(1) + ' lb · ' : '') + gm + ' g';
        h += '<button class="shop-item ' + (on ? 'on' : '') + '" data-act="shop" data-id="' + f.id + '" aria-pressed="' + on + '"><span class="box">' + IC.check + '</span><span class="grow b name">' + esc(f.name) + '</span><span class="small muted" style="white-space:nowrap">' + amt + '</span></button>';
      });
      h += '</div>';
    }
    return h;
  }

  /* ---------- PROGRESS ---------- */
  function vProgress() {
    const ph = PHASES[S.goal.phase];
    let h = '<header><div class="small muted b">' + ph.label + ' phase · ' + S.goal.kcal.toLocaleString() + ' kcal a day</div><h1>Progress</h1></header>';
    h += seg([['weight', 'Weight'], ['goal', 'Calorie goal'], ['data', 'Data']], U.prog.tab, 'progTab');
    if (U.prog.tab === 'weight') h += vWeight();
    else if (U.prog.tab === 'goal') h += vGoal();
    else h += vData();
    return h;
  }
  function vWeight() {
    const E = wEntries(), t = today();
    let h = '';
    if (E.length) {
      const lastW = E[E.length - 1].w, last7 = E.filter(e => e.d > addDays(t, -7)).map(e => e.w), since = r1(lastW - E[0].w);
      h += '<section class="card grid3"><div><div class="small muted b">Latest</div><div class="num" style="font-size:22px">' + fx(lastW) + '</div><div class="small muted">lb</div></div><div><div class="small muted b">7-day avg</div><div class="num" style="font-size:22px">' + (last7.length ? fx(avg(last7)) : '—') + '</div><div class="small muted">lb</div></div><div><div class="small muted b">Since start</div><div class="num" style="font-size:22px;color:' + (since >= 0 ? '#7DBBFF' : 'var(--warn)') + '">' + sign(since) + '</div><div class="small muted">lb since ' + fmtD(E[0].d) + '</div></div></section>';
    }
    h += '<section class="card blue col"><div class="b">Log a weigh-in</div><div class="row" style="gap:8px"><label class="field" style="flex:1 1 0"><span style="color:var(--blue-text)">Date</span><input id="w-date" class="input" type="date" max="' + t + '" value="' + t + '" style="height:46px"></label><label class="field" style="flex:1 1 0"><span style="color:var(--blue-text)">Weight (lb)</span><input id="w-val" class="input" type="number" inputmode="decimal" step="0.1" min="50" max="700" value="' + (S.weights[t] != null ? S.weights[t] : '') + '" placeholder="182.4" style="height:46px"></label></div><button class="btn sm" data-act="saveWeight">Save weigh-in</button><div class="small" style="color:var(--blue-text)">Weigh first thing in the morning, after the bathroom, before food.</div></section>';
    if (E.length < 2) return h + '<div class="card empty">Log at least two days to see your daily change and weekly review.</div>';
    // daily change chart
    const last = E.slice(-15), diffs = [];
    for (let i = 1; i < last.length; i++) diffs.push({ d: last[i].d, w: last[i].w, v: r1(last[i].w - last[i - 1].w), prevD: last[i - 1].d });
    const sel = diffs.find(x => x.d === U.prog.sel) || diffs[diffs.length - 1];
    const mx = Math.max(0.6, ...diffs.map(x => Math.abs(x.v)));
    h += '<section class="card col"><div class="between"><h2 style="font-size:17px">Daily change</h2><span class="small muted">Last ' + diffs.length + ' weigh-ins</span></div>';
    h += '<div class="small" style="color:var(--soft);min-height:36px">' + fmtDW(sel.d) + ' · ' + fx(sel.w) + ' lb · ' + sign(sel.v) + ' lb from ' + (sel.prevD === addDays(sel.d, -1) ? 'the day before' : fmtD(sel.prevD)) + '</div>';
    h += '<div class="bars" style="height:160px"><div class="zero" style="top:80px"></div>' + diffs.map(x => { const hh = Math.max(3, Math.round(Math.abs(x.v) / mx * 74)), on = x.d === sel.d; return '<button class="' + (on ? 'on' : '') + '" style="height:160px" data-act="wSel" data-d="' + x.d + '" aria-label="' + fmtD(x.d) + ': ' + sign(x.v) + ' lb"><i style="top:' + (x.v >= 0 ? 80 - hh : 80) + 'px;height:' + hh + 'px;background:' + (x.v >= 0 ? (on ? '#9ACBFF' : 'var(--p)') : (on ? '#FFD08A' : 'var(--warn)')) + '"></i></button>'; }).join('') + '</div>';
    h += '<div class="axis">' + diffs.map(x => '<span style="' + (x.d === sel.d ? 'color:var(--text)' : '') + '">' + WD[parse(x.d).getDay()].slice(0, 2) + '</span>').join('') + '</div>';
    h += '<div class="legend"><span><i style="background:var(--p)"></i>Gained</span><span><i style="background:var(--warn)"></i>Lost</span><span>Tap a bar for details</span></div></section>';
    // weekly review
    const G = weekGroups(), rows = [], thisMon = monday(t);
    for (let k = G.length - 1; k >= 1 && rows.length < 6; k--) {
      const c = r1(G[k].avg - G[k - 1].avg), current = G[k].mon === thisMon, rt = rateTag(c, current);
      rows.push('<div class="inner row"><div class="grow"><div class="b">' + fmtD(G[k].mon) + ' – ' + (current ? 'today' : fmtD(addDays(G[k].mon, 6))) + '</div><div class="small muted">Average ' + fx(G[k].avg) + ' lb · ' + G[k].vals.length + ' weigh-in' + (G[k].vals.length === 1 ? '' : 's') + '</div></div><div style="text-align:right"><div class="b" style="font-size:16px;color:' + (c >= 0 ? '#7DBBFF' : 'var(--warn)') + '">' + sign(c) + ' lb</div><div class="tiny b" style="color:' + rt.color + '">' + rt.tag + '</div></div></div>');
    }
    h += '<section class="card col" style="gap:8px"><div class="between"><h2 style="font-size:17px">Weekly review</h2><span class="small muted">Target ' + PHASES[S.goal.phase].rateText + '</span></div>' + (rows.length ? rows.join('') : '<div class="small muted">Needs weigh-ins in two different weeks.</div>') + '<div class="small muted">Each week compares its average weight with the week before, so one heavy day doesn’t skew it.</div></section>';
    // recent entries
    h += '<section class="card col" style="gap:4px"><h2 style="font-size:17px;margin-bottom:4px">Recent weigh-ins</h2>' + E.slice(-10).reverse().map(e => '<div class="food-line" style="font-size:14px"><span class="grow">' + fmtDW(e.d) + '</span><b>' + fx(e.w) + ' lb</b><button class="x" data-act="rmWeight" data-d="' + e.d + '" aria-label="Delete weigh-in for ' + fmtD(e.d) + '">' + IC.x + '</button></div>').join('') + '</section>';
    return h;
  }
  function vGoal() {
    const G = S.goal, g = targets(), diff = G.kcal - G.maint, end = addDays(G.start, G.weeks * 7 - 1);
    let h = '<section class="card col"><h2 style="font-size:17px">Phase</h2><div class="grid3" style="gap:6px">' + Object.keys(PHASES).map(k => '<button class="pill ' + (G.phase === k ? 'on' : '') + '" style="height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center" data-act="phase" data-v="' + k + '"><span class="b" style="font-size:14px">' + PHASES[k].label + '</span><span class="tiny" style="opacity:.85">' + PHASES[k].sub + '</span></button>').join('') + '</div></section>';
    h += '<section class="card blue col"><div class="kicker">Daily calories</div><div class="row"><button class="icon-btn" style="width:48px;height:48px;background:var(--blue-line)" data-act="kcal" data-d="-50" aria-label="50 fewer calories">−</button><div class="grow" style="text-align:center"><span class="num" style="font-size:36px">' + G.kcal.toLocaleString() + '</span><span class="small" style="color:var(--blue-text)"> kcal</span></div><button class="icon-btn" style="width:48px;height:48px;background:var(--blue-line)" data-act="kcal" data-d="50" aria-label="50 more calories">+</button></div>';
    h += '<div class="small" style="color:var(--blue-text)">That is ' + (diff === 0 ? 'right at' : Math.abs(diff).toLocaleString() + ' kcal ' + (diff > 0 ? 'above' : 'below')) + ' your maintenance estimate.</div>';
    h += '<div class="grid3" style="gap:8px">' + [['Protein', g.p, 'var(--p)'], ['Carbs', g.c, 'var(--c)'], ['Fat', g.f, 'var(--f)']].map(([n, v, c]) => '<div style="background:#0F1B2B;border-radius:12px;padding:10px"><div class="tiny b" style="color:' + c + '">' + n + '</div><div class="b" style="font-size:17px">' + v + ' g</div></div>').join('') + '</div>';
    h += '<div class="small" style="color:var(--blue-text)">Protein ≈ 1 g per lb of your latest weight, fat 25% of calories, carbs fill the rest.</div></section>';
    h += '<section class="card col"><label class="field"><span>Maintenance estimate (kcal)</span><input class="input" type="number" inputmode="numeric" step="10" min="1000" max="6000" data-ch="maint" value="' + G.maint + '"></label><div class="small muted">Picking a phase sets calories from this: cut −500, maintain ±0, bulk +250. Adjust after 2–3 weeks if the weekly review keeps saying above or below target.</div></section>';
    h += '<section class="card col"><div class="between"><h2 style="font-size:17px">How long</h2><span class="small" style="color:var(--soft)">' + fmtD(G.start) + ' – ' + fmtD(end) + '</span></div><div class="grid4">' + [4, 8, 12, 16].map(w => '<button class="pill ' + (G.weeks === w ? 'on' : '') + '" data-act="weeks" data-v="' + w + '">' + w + ' wk</button>').join('') + '</div><label class="field"><span>Start date</span><input class="input" type="date" data-ch="start" value="' + G.start + '"></label><div class="small" style="color:var(--soft)">Weekly target: <b style="color:var(--text)">' + PHASES[G.phase].rateText + '</b>. Changes save as you make them.</div></section>';
    return h;
  }
  function vData() {
    return '<section class="card col"><h2 style="font-size:17px">Your data</h2><div class="small muted">Everything is stored only in this browser on this phone. Export a backup now and then, and use it to move to a new phone.</div><button class="btn sm ghost" data-act="exportData">Export backup (.json)</button><label class="btn sm ghost" style="cursor:pointer">Import backup<input type="file" accept="application/json,.json" data-ch="importFile" style="display:none"></label></section>' +
      '<section class="card col"><h2 style="font-size:17px">Testing</h2><div class="small muted">Fill the app with 4 weeks of sample weigh-ins and 7 weeks of workouts so every chart has something to show. This replaces your current data.</div><button class="btn sm ghost" data-act="sampleData">Load sample data</button><button class="btn sm danger" data-act="resetData">Erase all data</button></section>' +
      '<section class="card col"><h2 style="font-size:17px">Install on your phone</h2><div class="small" style="color:var(--soft)"><b>iPhone (Safari):</b> Share button → Add to Home Screen.<br><b>Android (Chrome):</b> ⋮ menu → Add to Home screen / Install app.</div></section>';
  }

  /* ---------- WORKOUT ---------- */
  function vWorkout() {
    let h = '';
    const a = S.active;
    if (!a) {
      h += '<header><div class="small muted b">4-day upper / lower split</div><h1>Workout</h1></header>' + wseg('workout');
      const sum = U.wk.summary && S.sessions.find(s => s.id === U.wk.summary);
      if (sum) {
        const ups = sum.ups.map(u => esc(EX[u.id].name) + ' → ' + u.to + ' lb').join(', ');
        h += '<section class="card green col" style="gap:6px"><div class="kicker" style="color:#8FE6BC">Workout complete</div><div class="b" style="font-size:22px">' + clock(sum.finishedAt - sum.startedAt) + ' · ' + sum.volume.toLocaleString() + ' lb lifted</div><div class="small" style="color:#BFE8D4">' + (sum.ups.length ? 'Going up next time: ' + ups + '.' : 'No weight increases this time — beat your reps next session.') + '</div><button class="link" style="align-self:flex-start;color:#8FE6BC" data-act="dismissSum">Dismiss</button></section>';
      }
      const sched = SCHEDULE[new Date().getDay()], doneT = sched && S.sessions.some(s => s.date === today() && s.day === sched);
      if (sched && doneT) h += '<section class="card col"><div class="b">' + D.days[sched].name + ' is done for today</div><div class="small muted">Next up: ' + nextDay() + '. Recover well.</div></section>';
      else if (sched) h += '<section class="card blue col"><div class="kicker">Scheduled today · ' + WD[new Date().getDay()] + '</div><div class="b" style="font-size:20px">' + D.days[sched].name + '</div><div class="small" style="color:var(--blue-text)">' + D.days[sched].focus + ' · ' + D.days[sched].ex.map(id => EX[id].name).join(', ') + '</div><button class="btn block" data-act="start" data-day="' + sched + '">Start ' + D.days[sched].name + '</button></section>';
      else h += '<section class="card col"><div class="b">Rest day</div><div class="small muted">Next up: ' + nextDay() + '. You can still start any workout below.</div></section>';
      h += '<h2>Start another day</h2><div class="col" style="gap:8px">' + Object.keys(D.days).filter(k => k !== sched).map(k => '<section class="card tight row"><div class="grow"><div class="b">' + D.days[k].name + '</div><div class="small muted">' + WD[D.days[k].dow] + ' · ' + D.days[k].focus + '</div></div><button class="btn sm ghost" data-act="start" data-day="' + k + '">Start</button></section>').join('') + '</div>';
      return h;
    }
    const day = D.days[a.day], now = Date.now();
    let done = 0, total = 0, vol = 0;
    a.ex.forEach(e => e.sets.forEach(s => { total++; if (s.done) { done++; vol += (e.w || 0) * s.reps * (EX[e.id].perDb ? 2 : 1); } }));
    h += '<header><div class="small muted b">' + fmtDW(a.date) + ' · in progress</div><h1>' + day.name + '</h1></header>' + wseg('workout');
    h += '<section class="card blue col"><div class="grid3"><div><div class="kicker">Elapsed</div><div class="num" style="font-size:22px" data-clock="elapsed">' + clock(now - a.startedAt) + '</div></div><div><div class="kicker">Sets</div><div class="num" style="font-size:22px">' + done + '/' + total + '</div></div><div><div class="kicker">Volume</div><div class="num" style="font-size:22px">' + Math.round(vol).toLocaleString() + '</div></div></div>' +
      '<div class="bar" style="height:8px;background:var(--blue-line)"><i style="width:' + Math.round(done / total * 100) + '%;background:var(--accent)"></i></div><div class="row small b" style="gap:8px;color:var(--accent-soft)" data-clock="rest">' + restText() + '</div></section>';
    h += '<div class="col" style="gap:8px">' + a.ex.map((e, i) => {
      const x = EX[e.id], d = e.sets.filter(s => s.done).length, complete = d === e.sets.length, open = U.wk.open === i, v = verdict(e);
      let status, sc;
      if (complete) { status = 'Done in ' + clock(e.endAt - e.startAt) + (v.up ? ' · next ' + (v.next ? v.next + ' lb' : 'add weight') : ''); sc = v.up ? 'var(--good)' : 'var(--soft)'; }
      else if (d) { status = '<span data-clock="ex:' + i + '">' + clock(now - e.startAt) + '</span> so far · ' + d + '/' + e.sets.length + ' sets'; sc = '#7DBBFF'; }
      else status = 'Not started', sc = 'var(--muted)';
      let s = '<div class="acc ' + (open ? 'open' : '') + '"><div class="row" style="gap:4px;padding-right:8px"><button class="acc-head grow" data-act="exOpen" data-i="' + i + '" aria-expanded="' + open + '"><span class="badge ' + (complete ? 'done' : '') + '">' + (i + 1) + '</span><span class="grow"><span class="b" style="display:block">' + esc(x.name) + '</span><span class="small muted" style="display:block">' + scheme(x) + ' · ' + wLabel(x, e.w) + '</span><span class="small b" style="display:block;color:' + sc + '">' + status + '</span></span></button>' +
        '<button class="icon-btn play" data-act="demo" data-id="' + x.id + '" aria-label="How to do ' + esc(x.name) + '">' + IC.play + '</button></div>';
      if (open) {
        const isBW = !x.start && !e.w;
        s += '<div class="acc-body"><div class="set-head"><span>SET</span><span style="text-align:center">' + (isBW ? '' : (x.added ? '+LB' : 'LB')) + '</span><span style="text-align:center">REPS</span><span></span></div>';
        e.sets.forEach((st, j) => {
          s += '<div class="set-row ' + (st.done ? 'done' : '') + '"><span style="padding-left:6px"><b>Set ' + (j + 1) + '</b>' + (j === 0 ? '<span class="tiny muted" style="display:block">' + (x.perSide ? 'each leg' : x.perDb ? 'per dumbbell' : '') + '</span>' : '') + '</span>' +
            (isBW ? '<span class="b" style="text-align:center">BW</span>' : (j === 0 ? '<input class="w" type="number" inputmode="decimal" step="2.5" min="0" value="' + e.w + '" data-ch="exW" data-i="' + i + '" aria-label="Weight in pounds for ' + esc(x.name) + '">' : '<span class="b" style="text-align:center;color:var(--muted)">' + e.w + '</span>')) +
            '<span class="stepper"><button data-act="reps" data-i="' + i + '" data-s="' + j + '" data-d="-1" aria-label="Fewer reps">−</button><span class="v" style="color:' + (st.reps < x.lo ? 'var(--warn)' : 'var(--text)') + '">' + st.reps + '</span><button data-act="reps" data-i="' + i + '" data-s="' + j + '" data-d="1" aria-label="More reps">+</button></span>' +
            '<button class="check ' + (st.done ? 'on' : '') + '" data-act="tick" data-i="' + i + '" data-s="' + j + '" aria-label="' + (st.done ? 'Undo' : 'Complete') + ' set ' + (j + 1) + '" aria-pressed="' + st.done + '">' + IC.check + '</button></div>';
        });
        s += '<div class="verdict ' + (complete && v.up ? 'up' : '') + '"><span style="color:' + (complete && v.up ? 'var(--good)' : '#7DBBFF') + '">' + IC.up + '</span><span>' + esc(v.text) + '</span></div></div>';
      }
      return s + '</div>';
    }).join('') + '</div>';
    h += '<button class="btn block" data-act="finish">Finish workout</button><button class="link" data-act="discard" style="align-self:center;color:var(--muted)">Discard this session</button>';
    return h;
  }
  function restText() {
    const a = S.active; if (!a) return '';
    const left = a.restEnd - Date.now();
    return IC.clock + '<span>' + (left > 0 ? 'Rest ' + clock(left) + ' · next set when the timer ends' : (a.restEnd ? 'Rest done · go when ready' : 'Tick a set to start the rest timer')) + '</span>';
  }
  function nextDay() {
    const d = new Date().getDay();
    for (let i = 1; i <= 7; i++) { const k = SCHEDULE[(d + i) % 7]; if (k) return D.days[k].name + ' on ' + WD[(d + i) % 7]; }
    return '';
  }

  /* ---------- PLAN ---------- */
  function vPlan() {
    const t = today(), mon = monday(t);
    const doneDays = {}; S.sessions.filter(s => s.date >= mon).forEach(s => { doneDays[s.day] = s; });
    let h = '<header><div class="small muted b">4 days a week</div><h1>Upper / lower split</h1></header>' + wseg('plan');
    h += '<section class="card" style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;padding:12px">';
    for (let i = 0; i < 7; i++) {
      const d = addDays(mon, i), dow = parse(d).getDay(), k = SCHEDULE[dow], isT = d === t;
      const dot = k ? (doneDays[k] ? 'var(--good)' : (isT ? 'var(--accent)' : '#3A4757')) : 'transparent';
      h += '<div style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 0;border-radius:10px;' + (isT ? 'background:var(--accent-bg);border:1px solid var(--accent)' : 'border:1px solid transparent') + '"><span class="tiny b muted">' + WD[dow].slice(0, 2) + '</span><span class="small b" style="color:' + (k ? 'var(--text)' : '#7D8996') + '">' + (k || 'Rest') + '</span><span style="width:8px;height:8px;border-radius:99px;background:' + dot + '"></span></div>';
    }
    h += '</section><div class="col" style="gap:8px">';
    Object.keys(D.days).forEach(k => {
      const dd = D.days[k], open = U.planOpen === k, s = doneDays[k];
      h += '<div class="acc ' + (open ? 'open' : '') + '"><button class="acc-head" data-act="planOpen" data-v="' + k + '" aria-expanded="' + open + '"><div class="grow"><div class="tiny b" style="letter-spacing:.4px;color:' + (s ? 'var(--good)' : '#7DBBFF') + '">' + WD[dd.dow].toUpperCase() + (s ? ' · DONE IN ' + Math.round((s.finishedAt - s.startedAt) / 60000) + ' MIN' : '') + '</div><div class="b" style="font-size:16px;margin-top:2px">' + dd.name + '</div><div class="small muted">' + dd.focus + ' · ' + dd.ex.length + ' exercises</div></div>' + IC.chev + '</button>';
      if (open) {
        h += '<div class="acc-body">' + dd.ex.map(id => { const x = EX[id]; return '<div class="inner row"><div class="grow"><div class="b" style="font-size:14px">' + esc(x.name) + '</div><div class="small muted">' + scheme(x) + ' · rest ' + clock(x.rest * 1000) + '</div></div><div style="text-align:right"><div class="b">' + (x.start || S.lifts[id] ? (x.added ? '+' : '') + curW(id) + ' lb' : 'BW') + '</div><div class="tiny muted">' + (x.inc ? '+' + x.inc + ' lb steps' : '') + '</div></div></div>'; }).join('');
        h += S.active ? '<a class="btn sm block" href="#/workout">Resume current session</a>' : '<button class="btn sm block" data-act="start" data-day="' + k + '">Start ' + dd.name + '</button>';
        h += '</div>';
      }
      h += '</div>';
    });
    h += '</div><section class="card blue col" style="gap:8px"><h2 style="font-size:17px">How the weights go up</h2><div class="small" style="color:#C9D8E8">Each exercise has a rep range. Hit the top of it on every set and the next session’s weight goes up automatically:</div><div class="grid2"><div style="background:#0F1B2B;border-radius:12px;padding:10px"><div class="b" style="font-size:18px">+5 lb</div><div class="small" style="color:var(--blue-text)">Presses, dumbbells, arms and shoulders</div></div><div style="background:#0F1B2B;border-radius:12px;padding:10px"><div class="b" style="font-size:18px">+10 lb</div><div class="small" style="color:var(--blue-text)">Squats, deadlifts, leg and cable machines</div></div></div><div class="small" style="color:#C9D8E8">Inside the range, the weight stays and you add reps. Fall below the bottom twice in a row and it drops one step.</div></section>';
    return h;
  }

  /* ---------- STATS ---------- */
  function vStats() {
    const t = today(), mon = monday(t), vol = U.stats.metric === 'volume';
    let h = '<header><div class="small muted b">Last 8 weeks</div><h1>Training stats</h1></header>' + wseg('stats');
    if (!S.sessions.length) return h + '<div class="card empty">Finish your first workout and your weekly volume, time and strength gains show up here. To try it out now, load sample data in Progress → Data.</div>';
    const weeks = [];
    for (let i = 7; i >= 0; i--) {
      const m = addDays(mon, -7 * i), ss = S.sessions.filter(s => monday(s.date) === m);
      weeks.push({ m, n: ss.length, vol: ss.reduce((a, s) => a + s.volume, 0), min: ss.reduce((a, s) => a + (s.finishedAt - s.startedAt) / 60000, 0) });
    }
    const w0 = weeks[7], w1 = weeks[6];
    const pct = (a, b) => b ? Math.round((a - b) / b * 100) : null;
    const vp = pct(w0.vol, w1.vol);
    h += '<section class="card blue grid3"><div><div class="kicker">Sessions</div><div class="num" style="font-size:22px">' + w0.n + ' / 4</div><div class="small" style="color:var(--blue-text)">this week</div></div><div><div class="kicker">Time</div><div class="num" style="font-size:22px">' + hm(w0.min) + '</div><div class="small" style="color:var(--blue-text)">' + (w0.n ? 'avg ' + Math.round(w0.min / w0.n) + ' min' : '—') + '</div></div><div><div class="kicker">Volume</div><div class="num" style="font-size:22px">' + (w0.vol / 1000).toFixed(1) + 'k</div><div class="small" style="color:var(--blue-text)">lb' + (vp != null ? ', ' + (vp >= 0 ? '+' : '−') + Math.abs(vp) + '% wk' : '') + '</div></div></section>';
    const val = w => vol ? w.vol : w.min, mx = Math.max(1, ...weeks.map(val));
    const sel = Math.min(7, Math.max(0, U.stats.sel)), sw = weeks[sel], sp = sel > 0 ? pct(val(sw), val(weeks[sel - 1])) : null;
    h += '<section class="card col"><div class="between"><h2 style="font-size:17px">Weekly progress</h2><div class="row" style="gap:4px">' + [['volume', 'Volume'], ['time', 'Time']].map(([id, l]) => '<button class="chip ' + (U.stats.metric === id ? 'on' : '') + '" style="height:34px" data-act="metric" data-v="' + id + '">' + l + '</button>').join('') + '</div></div>';
    h += '<div class="small" style="color:var(--soft);min-height:36px">Week of ' + fmtD(sw.m) + ': ' + (vol ? sw.vol.toLocaleString() + ' lb lifted' : hm(sw.min) + ' trained') + ' in ' + sw.n + ' session' + (sw.n === 1 ? '' : 's') + (sp != null && isFinite(sp) ? ' · ' + (sp >= 0 ? '+' : '−') + Math.abs(sp) + '% vs the week before' : '') + (sel === 7 ? ' (this week so far)' : '') + '.</div>';
    h += '<div class="vbars">' + weeks.map((w, i) => { const on = i === sel; return '<button class="' + (on ? 'on' : '') + '" data-act="statSel" data-v="' + i + '" aria-label="Week of ' + fmtD(w.m) + '"><b style="' + (on ? 'color:var(--text)' : '') + '">' + (vol ? (w.vol / 1000).toFixed(0) + 'k' : (w.min / 60).toFixed(1) + 'h') + '</b><i style="height:' + Math.max(2, Math.round(val(w) / mx * 128)) + 'px;background:' + (on ? '#9ACBFF' : (vol ? 'var(--accent)' : 'var(--good)')) + '"></i></button>'; }).join('') + '</div>';
    h += '<div class="axis" style="gap:6px">' + weeks.map((w, i) => '<span style="' + (i === sel ? 'color:var(--text)' : '') + '">' + (parse(w.m).getMonth() + 1) + '/' + parse(w.m).getDate() + '</span>').join('') + '</div>';
    h += '<div class="small muted">' + (vol ? 'Volume = weight × reps for every completed set (both dumbbells counted).' : 'Time runs from Start to Finish, rest included.') + '</div></section>';
    const thisWeek = S.sessions.filter(s => s.date >= mon);
    if (thisWeek.length) h += '<section class="card col" style="gap:8px"><h2 style="font-size:17px">This week’s sessions</h2>' + thisWeek.map(s => { const m = (s.finishedAt - s.startedAt) / 60000; return '<div class="row small"><span class="muted b" style="width:34px">' + WD[parse(s.date).getDay()] + '</span><span class="b" style="width:104px">' + D.days[s.day].name.replace(' body', '') + '</span><span class="bar grow" style="height:8px"><i style="width:' + Math.min(100, m / 75 * 100) + '%;background:' + (s.day[0] === 'U' ? 'var(--accent)' : 'var(--f)') + '"></i></span><span class="b" style="width:56px;text-align:right">' + Math.round(m) + ' min</span></div>'; }).join('') + '</section>';
    const main = ['deadlift', 'squat', 'leg_press', 'bench', 'pulldown', 'inc_db_press'], from8 = addDays(mon, -49);
    const rows = main.map(id => { const first = S.sessions.filter(s => s.date >= from8).map(s => s.ex.find(e => e.id === id && e.sets.some(st => st.done))).find(Boolean); return first ? { id, from: first.w, to: curW(id) } : null; }).filter(Boolean);
    if (rows.length) h += '<section class="card col" style="gap:8px"><div class="between"><h2 style="font-size:17px">Strength gains</h2><span class="small muted">Working weight</span></div>' + rows.map(r => '<div class="inner row"><span class="grow b">' + esc(EX[r.id].name) + '</span><span class="small muted">' + r.from + ' → <b style="color:var(--text)">' + r.to + ' lb</b></span><span class="b small" style="width:44px;text-align:right;color:' + (r.to >= r.from ? 'var(--good)' : 'var(--warn)') + '">' + (r.to >= r.from ? '+' : '−') + Math.abs(r.to - r.from) + '</span></div>').join('') + '</section>';
    return h;
  }

  /* ---------- sheets ---------- */
  function renderSheet() {
    const root = document.getElementById('sheet-root'), sh = U.sheet;
    document.body.classList.toggle('locked', !!sh);
    if (!sh) { root.innerHTML = ''; return; }
    let h = '';
    if (sh.type === 'add') {
      const it = item(sh.key); if (!it) { U.sheet = null; return renderSheet(); }
      const [k, p, c, f] = scaled(it, sh.amount), quick = it.unit === 'g' ? [50, 100, 150, 200] : [0.5, 1, 1.5, 2];
      h = '<div class="grab"></div><div><div class="b" style="font-size:20px">' + esc(it.name) + '</div><div class="small muted" style="margin-top:3px">' + esc(it.src) + ' · values ' + (it.unit === 'g' ? 'per 100 g' : 'per serving') + '</div></div>' +
        '<div class="between"><span class="b" style="color:var(--soft)">Amount</span><div class="row" style="gap:6px"><button class="icon-btn" data-act="amt" data-d="-1" aria-label="Less">−</button><input class="input" id="amt-in" type="number" inputmode="decimal" step="' + (it.unit === 'g' ? 5 : 0.5) + '" min="0" value="' + sh.amount + '" data-in="amtIn" style="width:92px;text-align:center;font-weight:700;height:44px" aria-label="Amount in ' + (it.unit === 'g' ? 'grams' : 'servings') + '"><button class="icon-btn" data-act="amt" data-d="1" aria-label="More">+</button></div></div>' +
        '<div class="small muted" id="amt-label" style="text-align:right;margin-top:-8px">' + esc(amountLabel(it, sh.amount)) + '</div>' +
        '<div class="grid4">' + quick.map(q => '<button class="pill ' + (q === sh.amount ? 'on' : '') + '" data-act="amtSet" data-v="' + q + '">' + q + (it.unit === 'g' ? ' g' : '') + '</button>').join('') + '</div>' +
        '<div class="grid4" id="amt-macros" style="gap:8px">' + sheetMacros(k, p, c, f) + '</div>' +
        '<div class="grid4">' + MEALS.map(m => '<button class="pill ' + (sh.meal === m ? 'on' : '') + '" data-act="sheetMeal" data-v="' + m + '">' + m + '</button>').join('') + '</div>' +
        '<button class="btn block" data-act="addConfirm">Add to ' + sh.meal + '</button>';
    } else if (sh.type === 'backup') {
      h = '<div class="grab"></div><div class="between"><div class="b" style="font-size:20px">Backup</div><button class="icon-btn" data-act="closeSheet" aria-label="Close">' + IC.x + '</button></div>' +
        '<div class="small muted">Copy this text and keep it somewhere safe, such as a note or an email to yourself.</div>' +
        '<textarea id="backup-text" class="input" readonly style="height:140px;padding:10px;font-size:12px;font-family:monospace">' + esc(JSON.stringify(S)) + '</textarea>' +
        '<button class="btn sm" data-act="copyBackup">Copy backup</button>' +
        '<div class="sep"></div><div class="small muted">To restore, paste a backup here:</div>' +
        '<textarea id="restore-text" class="input" style="height:90px;padding:10px;font-size:12px;font-family:monospace" placeholder="Paste backup text"></textarea>' +
        '<button class="btn sm ghost" data-act="pasteImport">Restore from pasted text</button>';
    } else if (sh.type === 'demo') {
      const x = EX[sh.id], a = S.active, e = a && a.ex.find(z => z.id === x.id), w = e ? e.w : curW(x.id);
      const url = x.video || 'https://www.youtube.com/results?search_query=' + encodeURIComponent(x.name + ' proper form tutorial');
      h = '<div class="grab"></div><div class="between" style="align-items:flex-start"><div><div class="b" style="font-size:20px">' + esc(x.name) + '</div><div class="small muted" style="margin-top:3px">' + scheme(x) + ' at ' + wLabel(x, w) + ' · rest ' + clock(x.rest * 1000) + '</div></div><button class="icon-btn" data-act="closeSheet" aria-label="Close">' + IC.x + '</button></div>' +
        '<a class="video-tile" href="' + esc(url) + '" target="_blank" rel="noopener"><span class="play" style="color:#08111C">' + IC.play.replace('width:18px;height:18px', 'width:26px;height:26px') + '</span><span>' + (x.video ? 'Watch the demo video' : 'Watch demo videos on YouTube') + '</span></a>' +
        '<div><div class="kicker" style="margin-bottom:6px">How to do it</div><ol class="steps">' + x.cues.map(c => '<li>' + esc(c) + '</li>').join('') + '</ol></div>' +
        '<div class="avoid"><div class="tiny b" style="color:#FFD08A;letter-spacing:.4px;margin-bottom:4px">AVOID</div>' + x.avoid.map(t => '<div>' + esc(t) + '</div>').join('') + '</div>';
    }
    root.innerHTML = '<div class="sheet-wrap"><button class="sheet-bg" data-act="closeSheet" aria-label="Close"></button><div class="sheet" role="dialog" aria-modal="true">' + h + '</div></div>';
  }
  function sheetMacros(k, p, c, f) {
    return [['Calories', Math.round(k), '', 'var(--soft)'], ['Protein', fx(p), ' g', 'var(--p)'], ['Carbs', fx(c), ' g', 'var(--c)'], ['Fat', fx(f), ' g', 'var(--f)']].map(([n, v, u, col]) => '<div class="inner" style="padding:10px 8px"><div class="tiny b" style="color:' + col + '">' + n + '</div><div class="b" style="font-size:17px">' + v + u + '</div></div>').join('');
  }
  function refreshSheetNumbers() {
    const sh = U.sheet, it = sh && item(sh.key); if (!it) return;
    const [k, p, c, f] = scaled(it, sh.amount);
    const m = document.getElementById('amt-macros'); if (m) m.innerHTML = sheetMacros(k, p, c, f);
    const l = document.getElementById('amt-label'); if (l) l.textContent = amountLabel(it, sh.amount);
  }

  /* ---------- actions ---------- */
  const go = r => { if (location.hash === '#/' + r) render(); else location.hash = '#/' + r; };
  let toastT;
  function toast(msg) { const el = document.getElementById('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200); }
  function setWeight(d, raw) {
    const v = parseFloat(raw);
    if (!d || !isFinite(v) || v < 50 || v > 700) { toast('Enter a weight between 50 and 700 lb'); return false; }
    S.weights[d] = r1(v); save(); return true;
  }

  const A = {
    goGoal: () => { U.prog.tab = 'goal'; go('progress'); },
    addTo: d => { U.addMeal = d.meal; U.food.q = ''; go('food'); },
    rmEntry: d => { const L = S.log[today()]; if (!L) return; L[d.meal] = L[d.meal].filter(e => e.id !== d.id); save(); render(); },
    saveWeightToday: () => { if (setWeight(today(), document.getElementById('w-today').value)) { toast('Weight saved'); render(); } },
    foodCat: d => { U.food.cat = d.v; render(); },
    openAdd: d => { const it = item(d.key); if (!it) return; U.sheet = { type: 'add', key: d.key, amount: it.unit === 'g' ? 100 : 1, meal: it.meal && !U.addMeal ? it.meal : defaultMeal() }; renderSheet(); },
    amt: d => { const it = item(U.sheet.key), st = it.unit === 'g' ? 10 : 0.5; U.sheet.amount = Math.max(0, r1(U.sheet.amount + st * +d.d)); renderSheet(); },
    amtSet: d => { U.sheet.amount = +d.v; renderSheet(); },
    sheetMeal: d => { U.sheet.meal = d.v; renderSheet(); },
    addConfirm: () => {
      const sh = U.sheet, it = item(sh.key);
      if (!(sh.amount > 0)) { toast('Set an amount first'); return; }
      addEntry(today(), sh.meal, it, sh.amount); toast('Added to ' + sh.meal); U.sheet = null; renderSheet();
      if (U.addMeal) { U.addMeal = null; go('today'); } else render();
    },
    closeSheet: () => { U.sheet = null; renderSheet(); },
    copyBackup: () => {
      const ta = document.getElementById('backup-text'), txt = ta ? ta.value : '';
      const ok = () => toast('Backup copied. Paste it into a note or email to yourself.');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, () => { ta.select(); document.execCommand('copy'); ok(); });
      else { ta.select(); document.execCommand('copy'); ok(); }
    },
    pasteImport: () => {
      const ta = document.getElementById('restore-text');
      try { const s2 = JSON.parse(ta.value); if (!s2 || s2.v !== 1 || typeof s2.weights !== 'object') throw new Error('bad'); if (!confirm('Replace all current data with this backup?')) return; S = Object.assign(fresh(), s2); save(); U.sheet = null; toast('Backup imported'); render(); }
      catch (e) { toast('That text is not a Fuel & Lift backup'); }
    },
    // meals builder
    bAdd: () => { U.builder.items.push({ foodId: 'broccoli', g: 100 }); render(); },
    bRm: d => { U.builder.items.splice(+d.i, 1); render(); },
    bNew: () => { U.builder = newBuilder(); U.builder.items = []; U.builder.items.push({ foodId: 'chicken', g: 150 }); render(); },
    bSave: () => {
      const b = U.builder, name = b.name.trim();
      if (!name) { toast('Give the meal a name'); return; }
      const items = b.items.filter(it => +it.g > 0).map(it => ({ foodId: it.foodId, g: +it.g }));
      if (!items.length) { toast('Add at least one ingredient'); return; }
      const m = { id: b.id || uid(), name, servings: Math.max(1, Math.round(+b.servings || 1)), items };
      const i = S.meals.findIndex(x => x.id === m.id); if (i >= 0) S.meals[i] = m; else S.meals.push(m);
      save(); toast('Saved to My meals'); U.builder = newBuilder(); render();
    },
    editMeal: d => { const m = S.meals.find(x => x.id === d.id); if (!m) return; U.builder = JSON.parse(JSON.stringify(m)); render(); window.scrollTo(0, document.body.scrollHeight / 3); },
    bDel: () => { const b = U.builder; if (!b.id || !confirm('Delete “' + b.name + '”? Logged entries stay in your history.')) return; S.meals = S.meals.filter(x => x.id !== b.id); save(); U.builder = newBuilder(); render(); },
    // recipes
    recWeek: d => { S.recipeWeek = d.v; save(); render(); },
    recTab: d => { U.rec.tab = d.v; render(); },
    recOpen: d => { U.rec.open = U.rec.open === d.id ? '' : d.id; render(); },
    logRecipe: d => { const it = item('r:' + d.id); addEntry(today(), it.meal, it, 1); toast('Logged 1 serving to ' + it.meal); },
    shop: d => { const k = S.recipeWeek + ':' + d.id; if (S.shop[k]) delete S.shop[k]; else S.shop[k] = 1; save(); render(); },
    shopClear: () => { Object.keys(S.shop).forEach(k => { if (k.startsWith(S.recipeWeek + ':')) delete S.shop[k]; }); save(); render(); },
    // progress
    progTab: d => { U.prog.tab = d.v; render(); },
    saveWeight: () => { const d = document.getElementById('w-date').value; if (d > today()) { toast('That date is in the future'); return; } if (setWeight(d, document.getElementById('w-val').value)) { U.prog.sel = null; toast('Saved ' + fmtD(d)); render(); } },
    wSel: d => { U.prog.sel = d.d; render(); },
    rmWeight: d => { if (!confirm('Delete the weigh-in for ' + fmtDW(d.d) + '?')) return; delete S.weights[d.d]; save(); render(); },
    phase: d => { S.goal.phase = d.v; S.goal.kcal = S.goal.maint + PHASES[d.v].delta; save(); render(); },
    kcal: d => { S.goal.kcal = Math.max(1200, Math.min(6000, S.goal.kcal + +d.d)); save(); render(); },
    weeks: d => { S.goal.weeks = +d.v; save(); render(); },
    exportData: () => {
      if (window.Capacitor) { U.sheet = { type: 'backup' }; renderSheet(); return; } // downloads don't work inside the Android app
      const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'fuel-lift-backup-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    },
    sampleData: () => { if (!confirm('Replace all your data with sample data?')) return; loadSample(); toast('Sample data loaded'); render(); },
    resetData: () => { if (!confirm('Erase everything in this app on this phone? This cannot be undone.')) return; S = fresh(); save(); wake(false); toast('All data erased'); render(); },
    // workout
    start: d => {
      if (S.active && !confirm('A session is already in progress. Discard it and start ' + D.days[d.day].name + '?')) { go('workout'); return; }
      startSession(d.day); go('workout');
    },
    dismissSum: () => { U.wk.summary = null; render(); },
    exOpen: d => { const i = +d.i; U.wk.open = U.wk.open === i ? null : i; const e = S.active.ex[i]; if (U.wk.open === i && !e.startAt) { e.startAt = Date.now(); save(); } render(); },
    demo: d => { U.sheet = { type: 'demo', id: d.id }; renderSheet(); },
    reps: d => { const st = S.active.ex[+d.i].sets[+d.s]; st.reps = Math.max(0, st.reps + +d.d); save(); render(); },
    tick: d => {
      const a = S.active, e = a.ex[+d.i], st = e.sets[+d.s], now = Date.now();
      st.done = !st.done; st.at = st.done ? now : null;
      if (st.done && !e.startAt) e.startAt = now;
      e.endAt = e.sets.every(s => s.done) ? now : null;
      if (st.done) { a.restEnd = now + EX[e.id].rest * 1000; U.restBuzzed = false; }
      if (e.endAt && U.wk.open === +d.i) { const nx = a.ex.findIndex(z => !z.sets.every(s => s.done)); if (nx >= 0) { U.wk.open = nx; if (!a.ex[nx].startAt) a.ex[nx].startAt = now; } }
      save(); render();
    },
    finish: () => {
      const a = S.active, left = a.ex.reduce((n, e) => n + e.sets.filter(s => !s.done).length, 0);
      if (!a.ex.some(e => e.sets.some(s => s.done))) { toast('Tick at least one set first, or discard the session'); return; }
      if (left && !confirm(left + ' set' + (left === 1 ? ' is' : 's are') + ' not ticked. Finish anyway?')) return;
      finishSession(); window.scrollTo(0, 0); render();
    },
    discard: () => { if (!confirm('Discard this session? Nothing from it will be saved.')) return; S.active = null; save(); wake(false); render(); },
    planOpen: d => { U.planOpen = U.planOpen === d.v ? null : d.v; render(); },
    metric: d => { U.stats.metric = d.v; render(); },
    statSel: d => { U.stats.sel = +d.v; render(); }
  };
  const IN = { // fire on each keystroke: never re-render the whole view here
    foodQ: v => { U.food.q = v; document.getElementById('food-results').innerHTML = foodResults(); },
    amtIn: v => { const n = parseFloat(v); U.sheet.amount = isFinite(n) && n >= 0 ? n : 0; refreshSheetNumbers(); },
    bName: v => { U.builder.name = v; },
    bServ: v => { U.builder.servings = v; document.getElementById('b-totals').innerHTML = builderTotals(); },
    bG: (v, d) => { U.builder.items[+d.i].g = v; document.getElementById('b-totals').innerHTML = builderTotals(); }
  };
  const CH = { // fire on change (blur / pick)
    bFood: (v, d) => { U.builder.items[+d.i].foodId = v; document.getElementById('b-totals').innerHTML = builderTotals(); },
    maint: v => { const n = Math.round(+v); if (n >= 1000 && n <= 6000) { S.goal.maint = n; save(); render(); } else toast('Enter 1,000–6,000 kcal'); },
    start: v => { if (v) { S.goal.start = v; save(); render(); } },
    exW: (v, d) => { const n = parseFloat(v); if (isFinite(n) && n >= 0) { S.active.ex[+d.i].w = r1(n); save(); } render(); },
    importFile: (v, d, el) => {
      const f = el.files && el.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try { const s = JSON.parse(rd.result); if (!s || s.v !== 1 || typeof s.weights !== 'object') throw new Error('bad'); if (!confirm('Replace all current data with this backup?')) return; S = Object.assign(fresh(), s); save(); toast('Backup imported'); render(); }
        catch (e) { toast('That file is not a Fuel & Lift backup'); }
      };
      rd.readAsText(f);
    }
  };

  /* ---------- sample data ---------- */
  function loadSample() {
    S = fresh();
    let seed = 7; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const t = today();
    for (let i = 27; i >= 1; i--) { const d = addDays(t, -i); S.weights[d] = r1(180.2 + (27 - i) * 0.065 + (rnd() - 0.5) * 0.9); }
    const mon = monday(t);
    for (let w = 7; w >= 0; w--) {
      Object.keys(D.days).forEach(k => {
        const dd = D.days[k], date = addDays(mon, -7 * w + ((dd.dow + 6) % 7));
        if (date >= t) return;
        if (w === 4 && k === 'LB') return; // a missed day
        const start = parse(date); start.setHours(18, 0, 0, 0);
        const dur = (52 + Math.round(rnd() * 10)) * 60000;
        const ex = dd.ex.map((id, j) => { const x = EX[id], wgt = x.start ? Math.max(0, x.start - x.inc * Math.ceil(w / 2)) : 0; return { id, w: wgt, startAt: start.getTime() + j * dur / 6, endAt: start.getTime() + (j + 1) * dur / 6, sets: Array.from({ length: x.sets }, (_, s) => ({ reps: s === x.sets - 1 && w % 2 ? x.lo : x.hi, done: true })) }; });
        const rec = { id: uid(), day: k, date, startedAt: start.getTime(), finishedAt: start.getTime() + dur, ex, ups: [] };
        rec.volume = sessionVolume(rec); S.sessions.push(rec);
      });
    }
    S.sessions.sort((a, b) => a.startedAt - b.startedAt);
    const L = dayLog(t);
    [['Breakfast', 'r:A3'], ['Lunch', 'r:A1']].forEach(([m, k]) => { const it = item(k), [kcal, p, c, f] = scaled(it, 1); L[m].push({ id: uid(), name: it.name, amount: 1, unit: 'serving', kcal: Math.round(kcal), p: r1(p), c: r1(c), f: r1(f) }); });
    save();
  }

  /* ---------- screen wake lock during a workout ---------- */
  let lock = null;
  async function wake(on) {
    try {
      if (on && 'wakeLock' in navigator && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
      if (!on && lock) { await lock.release(); lock = null; }
    } catch (e) { lock = null; }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.active) wake(true); });

  /* ---------- router ---------- */
  const VIEWS = { today: vToday, food: vFood, meals: vMeals, recipes: vRecipes, progress: vProgress, workout: vWorkout, plan: vPlan, stats: vStats };
  const TAB = { meals: 'food', plan: 'workout', stats: 'workout' };
  let lastRoute = null;
  function route() { const r = (location.hash || '').replace(/^#\/?/, '').split('?')[0]; return VIEWS[r] ? r : 'today'; }
  function render() {
    const r = route();
    if (r !== lastRoute) { if (r !== 'food') U.addMeal = r === 'food' ? U.addMeal : null; U.sheet = null; }
    document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === (TAB[r] || r)));
    const y = window.scrollY;
    document.getElementById('app').innerHTML = VIEWS[r]();
    renderSheet();
    if (r !== lastRoute) window.scrollTo(0, 0); else window.scrollTo(0, y);
    lastRoute = r;
  }
  window.addEventListener('hashchange', render);
  document.addEventListener('click', e => {
    const ext = e.target.closest('a[target="_blank"]');
    if (ext && window.Capacitor) { e.preventDefault(); location.href = ext.href; return; } // Android app: opens the system browser
    const el = e.target.closest('[data-act]'); if (!el) return;
    const fn = A[el.dataset.act]; if (!fn) return;
    e.preventDefault(); fn(el.dataset, el);
  });
  document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && IN[el.dataset.in]) IN[el.dataset.in](el.value, el.dataset, el); });
  document.addEventListener('change', e => { const el = e.target.closest('[data-ch]'); if (el && CH[el.dataset.ch]) CH[el.dataset.ch](el.value, el.dataset, el); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && U.sheet) { U.sheet = null; renderSheet(); } });

  // live clocks on the workout screen
  setInterval(() => {
    if (route() !== 'workout' || !S.active) return;
    const a = S.active, now = Date.now();
    document.querySelectorAll('[data-clock]').forEach(el => {
      const k = el.dataset.clock;
      if (k === 'elapsed') el.textContent = clock(now - a.startedAt);
      else if (k === 'rest') el.innerHTML = restText();
      else if (k.startsWith('ex:')) { const e = a.ex[+k.slice(3)]; if (e && e.startAt) el.textContent = clock(now - e.startAt); }
    });
    if (a.restEnd && now >= a.restEnd && !U.restBuzzed) { U.restBuzzed = true; if (navigator.vibrate) navigator.vibrate([200, 100, 200]); }
  }, 1000);

  render();
  const IN_APP = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !IN_APP) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
})();
