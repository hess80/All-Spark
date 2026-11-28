import { CHANNELS, MISMATCH_TYPES, RELATIONS } from './data.js';
import {
  CLASS_ORDER, CLASS_META, DATASET, PRESETS, channelKey, channelSample, channelCoverage,
  channelPairCapacity, computeNetworkStats, formatInt, formatCompact, senseNotes
} from './model.js';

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
  graphFilter: 'all',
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
  renderMatrix(); renderInspector(); drawGraph();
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
const nodes = {};
let W = 0, H = 0, dragging = null, moved = false;

function layoutNodes() {
  CLASS_ORDER.forEach((c, i) => {
    const a = (i / CLASS_ORDER.length) * Math.PI * 2 - Math.PI / 2;
    nodes[c] = { x: W / 2 + Math.cos(a) * W * 0.32, y: H / 2 + Math.sin(a) * H * 0.34 };
  });
}

function resizeCanvas() {
  const r = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  W = r.width; H = r.height;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  layoutNodes();
}

const radius = (c) => 18 + Math.log10(1 + state.counts[c]) * 5;
const pt = (e) => { const r = canvas.getBoundingClientRect(); const p = e.touches ? e.touches[0] || e.changedTouches[0] : e; return { x: p.clientX - r.left, y: p.clientY - r.top }; };
const hit = (p) => CLASS_ORDER.find((c) => Math.hypot(p.x - nodes[c].x, p.y - nodes[c].y) <= radius(c));

canvas.addEventListener('pointerdown', (e) => { const c = hit(pt(e)); if (c) { dragging = c; moved = false; canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const p = pt(e); moved = true;
  nodes[dragging].x = Math.min(W - 20, Math.max(20, p.x)); nodes[dragging].y = Math.min(H - 20, Math.max(20, p.y));
  drawGraph();
});
canvas.addEventListener('pointerup', () => {
  if (dragging && !moved) {
    if (pickSource) { pickSource = false; select(state.src, dragging); } else { pickSource = true; state.src = dragging; renderMatrix(); renderInspector(); }
    drawGraph();
  }
  dragging = null;
});
let pickSource = false;

function visible(s, t) {
  if (!state.layers[s] || !state.layers[t]) return false;
  if (state.graphFilter === 'selected') return s === state.src && t === state.tgt;
  if (state.graphFilter === 'from') return s === state.src;
  if (state.graphFilter === 'into') return t === state.tgt;
  return true;
}

function edge(s, t, w, color, bend) {
  const a = nodes[s], b = nodes[t];
  ctx.strokeStyle = color; ctx.lineWidth = w;
  ctx.beginPath();
  if (s === t) {
    const r = radius(s);
    ctx.arc(a.x, a.y - r - 8, 10, 0, Math.PI * 2);
  } else {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const cx = mx - (dy / len) * bend, cy = my + (dx / len) * bend;
    ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(cx, cy, b.x, b.y);
  }
  ctx.stroke();
}

function drawGraph() {
  ctx.clearRect(0, 0, W, H);
  for (const s of CLASS_ORDER) for (const t of CLASS_ORDER) {
    if (!visible(s, t)) continue;
    const key = channelKey(s, t);
    const n = channelSample(key).compatible.length;
    const focused = s === state.src && t === state.tgt;
    edge(s, t, 0.6 + Math.log2(1 + n) * 0.9, focused ? '#38bdf8' : CLASS_META[s].color + '55', 22);
  }
  for (const c of CLASS_ORDER) {
    if (!state.layers[c]) continue;
    const n = nodes[c], m = CLASS_META[c];
    ctx.beginPath(); ctx.arc(n.x, n.y, radius(c), 0, Math.PI * 2);
    ctx.fillStyle = m.bgSoft; ctx.fill();
    ctx.lineWidth = c === state.src || c === state.tgt ? 3 : 1.5;
    ctx.strokeStyle = c === state.src ? '#38bdf8' : c === state.tgt ? '#fbbf24' : m.color;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0'; ctx.textAlign = 'center'; ctx.font = '600 11px Inter, sans-serif';
    ctx.fillText(m.shortLabel, n.x, n.y - 2);
    ctx.fillStyle = '#94a3b8'; ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText(`${formatCompact(state.counts[c])} words`, n.x, n.y + 11);
  }
  const { compatible, strained } = channelSample(channelKey(state.src, state.tgt));
  $('graph-caption').textContent = `Focused edge: ${label(state.src)} → ${label(state.tgt)} · ${compatible.length} compatible · ${strained.length} strained (documented)`;
}

function renderLayers() {
  const box = $('layer-toggles');
  box.replaceChildren();
  for (const c of CLASS_ORDER) {
    const b = el('button', (state.layers[c] ? ON : OFF) + ' !px-2 !py-1', CLASS_META[c].shortLabel);
    b.type = 'button';
    b.addEventListener('click', () => { state.layers[c] = !state.layers[c]; renderLayers(); drawGraph(); });
    box.append(b);
  }
}

function renderDerived() { renderKpis(); renderTable(); renderLadder(); renderMatrix(); renderInspector(); }
function renderAll() { renderPresets(); renderControls(); renderDerived(); }

$('btn-matrix-raw').addEventListener('click', () => { state.matrixMode = 'raw'; renderMatrix(); });
$('btn-matrix-doc').addEventListener('click', () => { state.matrixMode = 'doc'; renderMatrix(); });
$('graph-filter').addEventListener('change', (e) => { state.graphFilter = e.target.value; drawGraph(); });
$('word-search').addEventListener('input', (e) => showWord(e.target.value));
const dl = $('word-list');
[...DATASET.words.keys()].sort().forEach((w) => { const o = document.createElement('option'); o.value = w; dl.append(o); });
window.addEventListener('resize', () => { resizeCanvas(); drawGraph(); });

renderAll(); renderMembers(); renderCoverage(); renderLayers(); showWord('light');
resizeCanvas();
drawGraph();
