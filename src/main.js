import { CHANNELS, MISMATCH_TYPES, RELATIONS } from './data.js?v=3';
import {
  CLASS_ORDER, CLASS_META, DATASET, PRESETS, channelKey, channelSample, channelCoverage,
  channelPairCapacity, computeNetworkStats, formatInt, formatCompact, senseNotes
} from './model.js?v=3';

const $ = (id) => document.getElementById(id);
const el = (tag, cls = '', text = '') => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
};

const state = {
  preset: '2m',
  counts: { ...PRESETS['2m'].counts },
  src: 'adjective',
  tgt: 'noun',
  matrixMode: 'raw',
  word: '',
  layers: Object.fromEntries(CLASS_ORDER.map((c) => [c, true]))
};

const BTN = 'px-3 py-1.5 rounded-lg text-xs font-medium border transition ';
const ON = BTN + 'bg-sky-500/20 text-sky-200 border-sky-400/40';
const OFF = BTN + 'bg-slate-800/90 text-slate-300 border-slate-700 hover:border-slate-500';
const label = (c) => CLASS_META[c].label;
const stats = () => computeNetworkStats(state.counts);
const matrixCount = (s, t) => (state.matrixMode === 'raw' ? channelPairCapacity(state.counts, s, t) : channelSample(channelKey(s, t)));

function renderPresets() {
  const box = $('preset-buttons');
  box.replaceChildren();
  for (const [id, p] of Object.entries(PRESETS)) {
    const b = el('button', state.preset === id ? ON : OFF, p.name);
    b.type = 'button';
    b.addEventListener('click', () => { state.preset = id; state.counts = { ...p.counts }; renderAll(); });
    box.append(b);
  }
}

function renderKpis() {
  const d = DATASET;
  const s = stats();
  const compat = d.connections.filter((c) => c.compatible).length;
  const cls = CLASS_ORDER.map((c) => `${CLASS_META[c].shortLabel} ${formatCompact(state.counts[c])}`).join(' · ');
  const items = [
    ['m words in pool (N = Σnᵢ)', formatInt(s.N), cls],
    ['n classes', String(CLASS_ORDER.length), '5 × 5 = 25 directed channels'],
    ['Directed pairs N(N−1)', formatCompact(s.totalNetworkPairs), formatInt(s.totalNetworkPairs)],
    ['Noun out-links nₙ(N−1)', formatCompact(s.perClass.noun.totalOut), `${s.perClass.noun.share.toFixed(1)}% of all directed pairs`],
    ['Curated example set', `${d.m} words`, `${d.connections.length} documented pairs (${compat} compatible · ${d.connections.length - compat} strained) · ${d.multiRole.length} multi-role`]
  ];
  const box = $('kpis');
  box.replaceChildren();
  for (const [k, v, sub] of items) {
    const c = el('div', 'rounded-xl bg-[#0d1322] border border-slate-800 p-3');
    c.append(el('div', 'text-[11px] uppercase tracking-wide text-slate-400', k), el('div', 'text-xl font-bold text-white font-mono-num', v), el('div', 'text-[11px] text-slate-500', sub));
    box.append(c);
  }
}

function renderControls() {
  const box = $('class-controls');
  box.replaceChildren();
  const max = PRESETS[state.preset].maxSlider;
  for (const cls of CLASS_ORDER) {
    const row = el('div');
    const head = el('div', 'flex items-center justify-between gap-2 mb-1 text-xs');
    const name = el('span', 'font-semibold', label(cls));
    name.style.color = CLASS_META[cls].color;
    const num = el('input', 'w-24 bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-right font-mono-num');
    num.type = 'number'; num.min = 0; num.value = state.counts[cls];
    const slider = el('input', 'spark-slider');
    slider.type = 'range'; slider.min = 0; slider.max = Math.max(max[cls], state.counts[cls]); slider.value = state.counts[cls];
    const set = (v) => { state.counts[cls] = Math.max(0, Math.round(Number(v) || 0)); renderDerived(); };
    slider.addEventListener('input', (e) => { num.value = e.target.value; set(e.target.value); });
    num.addEventListener('change', (e) => { slider.max = Math.max(slider.max, e.target.value); slider.value = e.target.value; set(e.target.value); });
    head.append(name, num);
    row.append(head, slider);
    box.append(row);
  }
}

function renderTable() {
  const s = stats();
  const body = $('class-table');
  body.replaceChildren();
  let within = 0, cross = 0;
  for (const cls of CLASS_ORDER) {
    const p = s.perClass[cls];
    within += p.within; cross += p.crossOut;
    const tr = el('tr', 'border-t border-slate-800');
    const name = el('td', 'py-1.5', label(cls));
    name.style.color = CLASS_META[cls].color;
    tr.append(name);
    for (const v of [formatInt(p.ni), formatCompact(p.within), formatCompact(p.crossOut), formatCompact(p.totalOut), p.share.toFixed(1) + '%']) tr.append(el('td', 'text-right font-mono-num', v));
    body.append(tr);
  }
  const foot = $('class-foot');
  foot.replaceChildren();
  const tr = el('tr');
  tr.append(el('td', 'py-1.5', 'Total'));
  for (const v of [formatInt(s.N), formatCompact(within), formatCompact(cross), formatCompact(s.totalNetworkPairs), '100%']) tr.append(el('td', 'text-right font-mono-num', v));
  foot.append(tr);
}

function renderLadder() {
  const body = $('ladder');
  body.replaceChildren();
  const rows = Object.entries(PRESETS).map(([id, p]) => [id, p, computeNetworkStats(p.counts)]);
  const maxLog = Math.log10(Math.max(...rows.map((r) => r[2].totalNetworkPairs)));
  for (const [id, p, st] of rows) {
    const tr = el('tr', 'border-t border-slate-800 cursor-pointer hover:bg-slate-800/40' + (state.preset === id ? ' bg-sky-500/10' : ''));
    tr.addEventListener('click', () => { state.preset = id; state.counts = { ...p.counts }; renderAll(); });
    const bar = el('div', 'h-2 rounded bg-emerald-400');
    bar.style.width = Math.max(2, (Math.log10(st.totalNetworkPairs) / maxLog) * 100) + '%';
    const cell = el('td', 'px-2'); cell.append(el('div', 'rounded bg-slate-800'));
    cell.firstChild.append(bar);
    tr.append(el('td', 'py-1.5', p.name));
    for (const v of [formatInt(st.N), formatCompact(st.totalNetworkPairs) + ' (' + formatInt(st.totalNetworkPairs) + ')', formatCompact(st.perClass.noun.totalOut), st.perClass.noun.share.toFixed(1) + '%']) tr.append(el('td', 'text-right font-mono-num', v));
    tr.append(cell);
    body.append(tr);
  }
}

function select(src, tgt) {
  state.src = src; state.tgt = tgt;
  renderMatrix(); renderInspector();
}

function renderMatrix() {
  $('btn-matrix-raw').className = state.matrixMode === 'raw' ? ON : OFF;
  $('btn-matrix-doc').className = state.matrixMode === 'doc' ? ON : OFF;
  $('btn-matrix-raw').textContent = 'Raw capacity';
  $('btn-matrix-doc').textContent = 'Documented pairs';
  $('matrix-note').textContent = state.matrixMode === 'raw'
    ? 'Raw capacity nₐ×n_b for the current class sizes. Click a cell to inspect the connection.'
    : 'Curated example pairs per channel: ✓ compatible, ✗ strained. Click a cell to inspect.';
  const m = $('matrix');
  m.replaceChildren(el('div'));
  for (const t of CLASS_ORDER) { const h = el('div', 'text-[10px] text-center font-semibold uppercase', CLASS_META[t].shortLabel); h.style.color = CLASS_META[t].color; m.append(h); }
  for (const s of CLASS_ORDER) {
    const h = el('div', 'text-[10px] font-semibold uppercase self-center', CLASS_META[s].shortLabel);
    h.style.color = CLASS_META[s].color;
    m.append(h);
    for (const t of CLASS_ORDER) {
      const v = matrixCount(s, t);
      const sel = s === state.src && t === state.tgt;
      const cell = el('button', 'rounded-lg border p-2 text-center text-[11px] font-mono-num transition hover:brightness-125 ' + (sel ? 'ring-2 ring-sky-400' : ''));
      cell.type = 'button';
      cell.style.background = CLASS_META[s].bgSoft;
      cell.style.borderColor = CLASS_META[s].borderSoft;
      cell.textContent = state.matrixMode === 'raw' ? formatCompact(v) : `${v.compatible.length}✓ ${v.strained.length}✗`;
      cell.title = `${label(s)} → ${label(t)}`;
      cell.addEventListener('click', () => select(s, t));
      m.append(cell);
    }
  }
}

function wordChip(w, onClick) {
  const info = DATASET.words.get(w);
  const multi = info && info.classes.size > 1;
  const b = el('button', 'px-2 py-0.5 rounded-md border border-slate-700 bg-slate-800/70 hover:border-sky-400 text-[11px]', multi ? `${w} ◆` : w);
  b.type = 'button';
  b.addEventListener('click', onClick || (() => showWord(w, true)));
  return b;
}

function pairRow(c, perspective) {
  const row = el('div', 'rounded-lg border p-2 text-xs ' + (c.compatible ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-rose-500/30 bg-rose-500/5'));
  const top = el('div', 'flex flex-wrap items-center gap-1.5');
  top.append(wordChip(c.a), el('span', 'text-slate-500', '→'), wordChip(c.b));
  if (perspective) top.append(el('span', 'text-[10px] text-slate-500 ml-1', `${CLASS_META[c.src].shortLabel} → ${CLASS_META[c.tgt].shortLabel}`));
  if (!c.compatible) top.append(el('span', 'ml-auto text-[10px] uppercase tracking-wide text-rose-300', MISMATCH_TYPES[c.mismatch]));
  row.append(top, el('div', 'text-slate-400 mt-1', c.note));
  return row;
}

function renderInspector() {
  const key = channelKey(state.src, state.tgt);
  const ch = CHANNELS[key];
  const { compatible, strained } = channelSample(key);
  const cov = channelCoverage(key);
  const box = $('inspector');
  box.replaceChildren();
  const h = el('h2', 'text-sm font-bold text-white');
  h.append(el('span', '', label(state.src)), el('span', 'text-slate-500 mx-2', '→'), el('span', '', label(state.tgt)));
  const sub = el('div', 'text-xs text-slate-400 mt-1', `${RELATIONS[ch.relation]} · ${ch.meaning}`);
  const facts = el('div', 'grid grid-cols-2 md:grid-cols-4 gap-2 my-3 text-xs');
  for (const [k, v] of [
    ['Raw capacity (current sizes)', formatInt(channelPairCapacity(state.counts, state.src, state.tgt))],
    ['Possible in sample', formatInt(cov.possible)],
    ['Documented compatible', String(cov.compatible)],
    ['Documented strained', String(cov.strained)]
  ]) {
    const f = el('div', 'rounded-lg bg-slate-900/70 border border-slate-800 p-2');
    f.append(el('div', 'text-[10px] uppercase text-slate-400', k), el('div', 'font-mono-num text-white', v));
    facts.append(f);
  }
  const cols = el('div', 'grid md:grid-cols-2 gap-4');
  const mk = (title, color, list) => {
    const c = el('div', 'space-y-2');
    c.append(el('div', `text-[11px] font-semibold uppercase ${color}`, `${title} (${list.length})`));
    list.forEach((p) => c.append(pairRow(p)));
    return c;
  };
  cols.append(mk('Compatible pairs', 'text-emerald-300', compatible), mk('Strained pairs and why', 'text-rose-300', strained));
  const inv = new Set(); [...compatible, ...strained].forEach((c) => { inv.add(c.a); inv.add(c.b); });
  box.append(h, sub, facts, cols);
  box.append(el('div', 'text-[11px] text-slate-500 mt-3', `Same raw capacity treats every pair alike; the lists above are the curated part of this channel (${inv.size} distinct words).`));
}

function showWord(w, scroll) {
  state.word = w;
  $('word-search').value = w;
  const box = $('word-detail');
  box.replaceChildren();
  const info = DATASET.words.get(w.toLowerCase().trim());
  if (!info) { if (w) box.append(el('div', 'text-slate-500', 'Not in the sample dataset.')); return; }
  const head = el('div', 'flex flex-wrap items-center gap-2 mb-2');
  head.append(el('span', 'text-base font-bold text-white', info.word));
  for (const c of CLASS_ORDER) if (info.classes.has(c)) {
    const t = el('span', 'px-2 py-0.5 rounded-full border text-[10px]', CLASS_META[c].shortLabel);
    t.style.color = CLASS_META[c].color; t.style.borderColor = CLASS_META[c].borderSoft; t.style.background = CLASS_META[c].bgSoft;
    head.append(t);
  }
  box.append(head);
  box.append(el('div', 'text-slate-400 mb-2', `${info.out.length} outgoing · ${info.in.length} incoming connections${info.classes.size > 1 ? ' · multi-role in this dataset' : ''}`));
  const notes = senseNotes(info.word);
  if (notes) {
    const n = el('div', 'rounded-lg bg-slate-900/70 border border-slate-800 p-2 mb-3 space-y-0.5');
    n.append(el('div', 'text-[10px] uppercase text-slate-400', 'Roles and senses'));
    for (const [c, t] of Object.entries(notes)) n.append(el('div', 'text-slate-300', `${CLASS_META[c].shortLabel}: ${t}`));
    box.append(n);
  }
  const sec = (t, list) => {
    if (!list.length) return;
    box.append(el('div', 'text-[11px] font-semibold uppercase text-slate-400 mt-3 mb-1', t));
    const g = el('div', 'space-y-2');
    list.forEach((c) => g.append(pairRow(c, true)));
    box.append(g);
  };
  sec('Outgoing', info.out);
  sec('Incoming', info.in);
  if (scroll) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function renderMembers() {
  const box = $('members');
  box.replaceChildren();
  for (const cls of CLASS_ORDER) {
    const sec = el('div');
    const h = el('div', 'text-[11px] font-semibold uppercase mb-1', `${label(cls)} (${DATASET.counts[cls]})`);
    h.style.color = CLASS_META[cls].color;
    const chips = el('div', 'flex flex-wrap gap-1');
    DATASET.members[cls].forEach((w) => chips.append(wordChip(w)));
    sec.append(h, chips);
    box.append(sec);
  }
}

function renderCoverage() {
  const body = $('coverage');
  body.replaceChildren();
  const maxDoc = Math.max(...Object.keys(CHANNELS).map((k) => { const c = channelCoverage(k); return c.compatible + c.strained; }));
  for (const k of Object.keys(CHANNELS)) {
    const [s, t] = k.split('_to_');
    const c = channelCoverage(k);
    const tr = el('tr', 'border-t border-slate-800 cursor-pointer hover:bg-slate-800/40');
    tr.addEventListener('click', () => { select(s, t); $('inspector').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    const bar = el('div', 'flex h-2 rounded overflow-hidden bg-slate-800');
    const g = el('div', 'bg-emerald-400'); g.style.width = (c.compatible / maxDoc) * 100 + '%';
    const r = el('div', 'bg-rose-400'); r.style.width = (c.strained / maxDoc) * 100 + '%';
    bar.append(g, r);
    const cell = el('td', 'px-2'); cell.append(bar);
    tr.append(el('td', 'py-1.5', `${CLASS_META[s].shortLabel} → ${CLASS_META[t].shortLabel}`), el('td', 'text-right font-mono-num', formatInt(c.possible)), el('td', 'text-right font-mono-num text-emerald-300', c.compatible), el('td', 'text-right font-mono-num text-rose-300', c.strained), cell);
    body.append(tr);
  }
}

// ---------- Graph ----------
const canvas = $('graph');
const ctx = canvas.getContext('2d');
const POS = {
  stopword: { x: 0.17, y: 0.26 }, noun: { x: 0.5, y: 0.22 }, verb: { x: 0.82, y: 0.36 },
  adjective: { x: 0.72, y: 0.78 }, adverb: { x: 0.28, y: 0.76 }
};
const graphNodes = Object.fromEntries(CLASS_ORDER.map((c) => [c, { nx: POS[c].x, ny: POS[c].y, px: 0, py: 0, r: 30 }]));
let dragging = null, moved = false, pickSource = true, pulsePhase = 0, pulses = true;

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function pointer(evt) {
  const rect = canvas.getBoundingClientRect();
  const p = evt.touches && evt.touches.length ? evt.touches[0] : evt;
  return { x: p.clientX - rect.left, y: p.clientY - rect.top };
}

function pointerDown(evt) {
  const p = pointer(evt);
  for (const c of CLASS_ORDER) {
    const n = graphNodes[c];
    if (Math.hypot(p.x - n.px, p.y - n.py) <= n.r + 10) { dragging = c; moved = false; break; }
  }
}
function pointerMove(evt) {
  if (!dragging) return;
  moved = true;
  const p = pointer(evt), w = canvas.clientWidth, h = canvas.clientHeight;
  graphNodes[dragging].nx = Math.max(64, Math.min(w - 64, p.x)) / Math.max(1, w);
  graphNodes[dragging].ny = Math.max(56, Math.min(h - 56, p.y)) / Math.max(1, h);
}
function pointerUp() {
  if (dragging && !moved) {
    if (pickSource) { state.src = dragging; pickSource = false; select(state.src, state.tgt); }
    else { pickSource = true; select(state.src, dragging); }
  }
  dragging = null;
}
canvas.addEventListener('mousedown', pointerDown);
window.addEventListener('mousemove', pointerMove);
window.addEventListener('mouseup', pointerUp);
canvas.addEventListener('touchstart', pointerDown, { passive: true });
window.addEventListener('touchmove', (e) => { if (dragging) { e.preventDefault(); pointerMove(e); } }, { passive: false });
window.addEventListener('touchend', pointerUp);

function drawCurvedDirectedEdge(x1, y1, x2, y2, r1, r2, o) {
  const dx = x2 - x1, dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist, uy = dy / dist;
  const nx = -uy, ny = ux;
  const curveOffset = o.curveDir * 28;

  const sx = x1 + ux * r1, sy = y1 + uy * r1;
  const ex = x2 - ux * (r2 + 5), ey = y2 - uy * (r2 + 5);
  const cx = (sx + ex) / 2 + nx * curveOffset;
  const cy = (sy + ey) / 2 + ny * curveOffset;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(cx, cy, ex, ey);
  ctx.strokeStyle = o.strokeColor;
  ctx.lineWidth = o.lineWidth;
  ctx.stroke();

  const tx = ex - cx, ty = ey - cy;
  const tl = Math.hypot(tx, ty) || 1;
  const tux = tx / tl, tuy = ty / tl;
  const head = o.isFocused ? 9 : 6.5;
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex - head * (tux * 0.86 + tuy * 0.5), ey - head * (tuy * 0.86 - tux * 0.5));
  ctx.lineTo(ex - head * (tux * 0.86 - tuy * 0.5), ey - head * (tuy * 0.86 + tux * 0.5));
  ctx.closePath();
  ctx.fillStyle = o.strokeColor;
  ctx.fill();

  if (pulses && o.pulseAlpha > 0.05) {
    const t = (pulsePhase + o.phaseOffset) % 1;
    const it = 1 - t;
    const px = it * it * sx + 2 * it * t * cx + t * t * ex;
    const py = it * it * sy + 2 * it * t * cy + t * t * ey;
    ctx.beginPath();
    ctx.arc(px, py, o.isFocused ? 4 : 2.6, 0, Math.PI * 2);
    ctx.fillStyle = o.pulseColor;
    ctx.globalAlpha = o.pulseAlpha;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (o.label) {
    const lx = 0.25 * sx + 0.5 * cx + 0.25 * ex;
    const ly = 0.25 * sy + 0.5 * cy + 0.25 * ey;
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    const tw = ctx.measureText(o.label).width;
    ctx.fillStyle = 'rgba(7, 11, 20, 0.88)';
    ctx.fillRect(lx - tw / 2 - 5, ly - 9, tw + 10, 17);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.lineWidth = 1;
    ctx.strokeRect(lx - tw / 2 - 5, ly - 9, tw + 10, 17);
    ctx.fillStyle = '#e0f2fe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.label, lx, ly);
  }
  ctx.restore();
}

function edgeLabel(key) {
  const { compatible, strained } = channelSample(key);
  const ex = compatible[0];
  return `${ex ? `${ex.a} → ${ex.b}` : 'no example'} · ${compatible.length}✓ ${strained.length}✗`;
}

function drawGraph() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.35)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < w; gx += 36) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
  for (let gy = 0; gy < h; gy += 36) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

  const st = stats();
  for (const c of CLASS_ORDER) {
    const n = graphNodes[c];
    n.r = 24 + Math.max(0, Math.min(1, Math.log10(state.counts[c] + 10) / Math.log10(400010))) * 18;
    n.px = n.nx * w; n.py = n.ny * h;
  }

  const focusedKey = channelKey(state.src, state.tgt);
  let idx = 0;
  for (const s of CLASS_ORDER) {
    if (!state.layers[s]) continue;
    for (const t of CLASS_ORDER) {
      if (!state.layers[t] || s === t) continue;
      const key = channelKey(s, t);
      const isFocused = key === focusedKey;
      const touches = s === state.src || t === state.tgt;
      let o = { strokeColor: 'rgba(100, 116, 139, 0.22)', lineWidth: 1.1, pulseAlpha: 0.25, pulseColor: CLASS_META[s].color, label: null };
      if (isFocused) o = { strokeColor: '#38bdf8', lineWidth: 3, pulseAlpha: 0.95, pulseColor: '#7dd3fc', label: edgeLabel(key) };
      else if (touches) o = { ...o, strokeColor: 'rgba(148, 163, 184, 0.45)', lineWidth: 1.6, pulseAlpha: 0.5 };
      drawCurvedDirectedEdge(graphNodes[s].px, graphNodes[s].py, graphNodes[t].px, graphNodes[t].py, graphNodes[s].r, graphNodes[t].r,
        { ...o, curveDir: CLASS_ORDER.indexOf(s) < CLASS_ORDER.indexOf(t) ? 1 : -1, phaseOffset: (idx * 0.13) % 1, isFocused });
      idx++;
    }
  }

  if (state.src === state.tgt && state.layers[state.src]) {
    const n = graphNodes[state.src];
    ctx.save();
    ctx.beginPath();
    ctx.arc(n.px, n.py - n.r - 12, 12, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#e0f2fe'; ctx.textAlign = 'center';
    ctx.fillText('self: ' + edgeLabel(focusedKey), n.px, n.py - n.r - 28);
    ctx.restore();
  }

  for (const c of CLASS_ORDER) {
    const meta = CLASS_META[c], n = graphNodes[c];
    const active = state.layers[c];
    const focus = c === state.src || c === state.tgt;
    ctx.save();
    ctx.globalAlpha = active ? 1 : 0.35;
    if (active && focus) { ctx.beginPath(); ctx.arc(n.px, n.py, n.r + 7, 0, Math.PI * 2); ctx.fillStyle = meta.bgSoft; ctx.fill(); }
    ctx.beginPath(); ctx.arc(n.px, n.py, n.r, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a'; ctx.fill();
    ctx.lineWidth = focus ? 3 : 2; ctx.strokeStyle = meta.color; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff'; ctx.font = '700 11px Inter, sans-serif';
    ctx.fillText(meta.shortLabel, n.px, n.py - 5);
    ctx.fillStyle = meta.color; ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText(formatCompact(state.counts[c]), n.px, n.py + 8);
    ctx.fillStyle = '#94a3b8'; ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillText(`out: ${formatCompact(st.perClass[c].totalOut)}`, n.px, n.py + n.r + 13);
    ctx.restore();
  }

  $('canvas-focus').textContent = `Focus: ${state.src} → ${state.tgt}`;
  $('graph-caption').textContent = `Focus: ${label(state.src)} → ${label(state.tgt)} · raw ${formatInt(channelPairCapacity(state.counts, state.src, state.tgt))} pairs · ${edgeLabel(focusedKey)}`;
  if (pulses) pulsePhase = (pulsePhase + 0.0055) % 1;
}

function loop() { drawGraph(); requestAnimationFrame(loop); }

function renderLayers() {
  const box = $('layer-toggles');
  box.replaceChildren();
  for (const c of CLASS_ORDER) {
    const b = el('button', (state.layers[c] ? ON : OFF) + ' !px-2 !py-1', CLASS_META[c].shortLabel);
    b.type = 'button';
    b.addEventListener('click', () => { state.layers[c] = !state.layers[c]; renderLayers(); });
    box.append(b);
  }
}

function renderDerived() { renderKpis(); renderTable(); renderLadder(); renderMatrix(); renderInspector(); }
function renderAll() { renderPresets(); renderControls(); renderDerived(); }

$('btn-matrix-raw').addEventListener('click', () => { state.matrixMode = 'raw'; renderMatrix(); });
$('btn-matrix-doc').addEventListener('click', () => { state.matrixMode = 'doc'; renderMatrix(); });
$('btn-pulse').addEventListener('click', (e) => { pulses = !pulses; e.target.textContent = 'Flow pulses: ' + (pulses ? 'ON' : 'OFF'); });
$('btn-reset-graph').addEventListener('click', () => { for (const c of CLASS_ORDER) { graphNodes[c].nx = POS[c].x; graphNodes[c].ny = POS[c].y; } });
$('word-search').addEventListener('input', (e) => showWord(e.target.value));
const dl = $('word-list');
[...DATASET.words.keys()].sort().forEach((w) => { const o = document.createElement('option'); o.value = w; dl.append(o); });
window.addEventListener('resize', resizeCanvas);

renderAll(); renderMembers(); renderCoverage(); renderLayers(); showWord('light');
resizeCanvas();
requestAnimationFrame(loop);
