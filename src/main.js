import { CHANNELS, MISMATCH_TYPES, RELATIONS } from './data.js?v=11';
import {
  CLASS_ORDER, CLASS_META, DATASET, PRESETS, channelKey, channelSample, channelCoverage,
  channelPairCapacity, computeNetworkStats, formatInt, formatCompact, senseNotes,
  GROUPS, DEFAULT_POSITIONS, RANK_METRICS, rankClasses, exportJSON, exportCSV, parseCustom, loadCustom, IS_CUSTOM
} from './model.js?v=11';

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
  layers: Object.fromEntries(CLASS_ORDER.map((c) => [c, true])),
  srcFilter: 'all',
  tgtFilter: 'all',
  status: 'all',
  rank: 'pool',
  tab: 'overview',
  mx: 'all',
  mxSrc: 'all',
  mxTgt: 'all',
  memberClass: 'all'
};

const BTN = 'px-3 py-1.5 rounded-lg text-xs font-medium border transition ';
const ON = BTN + 'bg-sky-500/20 text-sky-200 border-sky-400/40';
const OFF = BTN + 'bg-slate-800/90 text-slate-300 border-slate-700 hover:border-slate-500';
const label = (c) => CLASS_META[c].label;
const stats = () => computeNetworkStats(state.counts);
const N_CLS = CLASS_ORDER.length;
const matrixCount = (s, t) => (state.matrixMode === 'raw' ? channelPairCapacity(state.counts, s, t) : channelSample(channelKey(s, t)));

function renderPresets() {
  const sel = $('preset-select');
  sel.replaceChildren();
  for (const [id, p] of Object.entries(PRESETS)) { const o = el('option', '', p.name); o.value = id; sel.append(o); }
  sel.value = state.preset;
  sel.onchange = () => { state.preset = sel.value; state.counts = { ...PRESETS[sel.value].counts }; renderAll(); };
}

function renderKpis() {
  const d = DATASET;
  const s = stats();
  const compat = d.connections.filter((c) => c.compatible).length;
  const cls = CLASS_ORDER.map((c) => `${CLASS_META[c].shortLabel} ${formatCompact(state.counts[c])}`).join(' · ');
  const hb = $('hdr-data');
  hb.textContent = IS_CUSTOM ? 'Custom import' : 'Curated sample';
  hb.className = 'px-2.5 py-1 rounded-lg border text-[11px] font-semibold ' + (IS_CUSTOM ? 'border-amber-400/40 bg-amber-400/10 text-amber-300' : 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300');
  hb.title = IS_CUSTOM ? 'Documented pairs come from your imported file' : 'Documented pairs are the hand-curated example set';
  $('pool-note').textContent = state.preset === 'sample'
    ? `${IS_CUSTOM ? 'Imported data' : 'Curated sample'}: N = ${formatInt(s.N)} words, the hand-built set behind every documented ✓/✗ pair. Capacity maths and documented pairs describe the same words.`
    : `${PRESETS[state.preset].name}: N = ${formatInt(s.N)} is a reference size that rescales raw capacity (N(N−1), nᵢ(N−1), nₐ×n_b) and graph node sizes. Its words are not listed or validated; documented ✓/✗ pairs still come from the ${DATASET.m}-word ${IS_CUSTOM ? 'imported' : 'curated'} set and are lower bounds.`;
  $('hdr-n').textContent = formatInt(s.N);
  $('hdr-cls').textContent = String(CLASS_ORDER.length);
  const items = [
    ['m words in pool (N = Σnᵢ)', formatInt(s.N), cls],
    ['n classes', String(CLASS_ORDER.length), `${CLASS_ORDER.length} × ${CLASS_ORDER.length} = ${CLASS_ORDER.length ** 2} directed channels (n²)`],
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
  renderMatrix(); renderInspector(); renderSel();
}

function matrixKeep(s, t) {
  if (state.mxSrc !== 'all' && state.mxSrc !== s) return false;
  if (state.mxTgt !== 'all' && state.mxTgt !== t) return false;
  const { compatible, strained } = channelSample(channelKey(s, t));
  if (state.mx === 'has') return compatible.length + strained.length > 0;
  if (state.mx === 'strained') return strained.length > 0 && compatible.length === 0;
  return true;
}

function renderMatrixFilters() {
  const box = $('matrix-filter');
  box.replaceChildren();
  for (const [v, t] of [['all', `All ${N_CLS * N_CLS}`], ['has', 'Has pairs'], ['strained', 'Strained-only']]) {
    const b = el('button', (state.mx === v ? ON : OFF) + ' !px-2 !py-1', t);
    b.type = 'button';
    b.addEventListener('click', () => { state.mx = v; renderMatrixFilters(); renderMatrix(); });
    box.append(b);
  }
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
  let shown = 0;
  m.style.gridTemplateColumns = `76px repeat(${N_CLS}, minmax(0, 1fr))`;
  m.replaceChildren(el('div'));
  for (const t of CLASS_ORDER) { const h = el('div', 'text-[9px] text-center font-semibold uppercase truncate', CLASS_META[t].shortLabel); h.title = label(t); h.style.color = CLASS_META[t].color; m.append(h); }
  for (const s of CLASS_ORDER) {
    const h = el('div', 'text-[9px] font-semibold uppercase self-center truncate', CLASS_META[s].shortLabel);
    h.style.color = CLASS_META[s].color;
    m.append(h);
    for (const t of CLASS_ORDER) {
      const v = matrixCount(s, t);
      const sel = s === state.src && t === state.tgt;
      const keep = matrixKeep(s, t);
      if (keep) shown++;
      const cell = el('button', 'rounded-md border px-0.5 py-1.5 text-center text-[10px] font-mono-num transition hover:brightness-125 ' + (sel ? 'ring-2 ring-sky-400' : ''));
      cell.type = 'button';
      cell.style.background = CLASS_META[s].bgSoft;
      cell.style.borderColor = CLASS_META[s].borderSoft;
      cell.textContent = state.matrixMode === 'raw' ? formatCompact(v) : `${v.compatible.length}✓${v.strained.length}✗`;
      cell.title = `${label(s)} → ${label(t)}`;
      if (!keep) cell.style.opacity = '0.2';
      cell.addEventListener('click', () => select(s, t));
      m.append(cell);
    }
  }
  $('matrix-count').textContent = `${shown} of ${N_CLS * N_CLS} channels shown`;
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
  if (perspective) { const cb = el('button', 'text-[10px] text-sky-300 ml-1 hover:underline', `${CLASS_META[c.src].shortLabel} → ${CLASS_META[c.tgt].shortLabel}`); cb.type = 'button'; cb.title = 'Open this channel in the Flow Graph'; cb.addEventListener('click', () => { select(c.src, c.tgt); setTab('graph'); }); top.append(cb); }
  if (!c.compatible) top.append(el('span', 'ml-auto text-[10px] uppercase tracking-wide text-rose-300', MISMATCH_TYPES[c.mismatch]));
  row.append(top, el('div', 'text-slate-400 mt-1', c.note));
  return row;
}

const jumpBtn = (t, fn) => { const b = el('button', 'px-2.5 py-1 rounded-lg text-xs bg-slate-800 text-sky-200 border border-slate-700 hover:border-sky-400', t); b.type = 'button'; b.addEventListener('click', fn); return b; };

// ---------- Tabs and shared selection ----------
const TABS = ['overview', 'matrix', 'graph', 'words', 'data'];
const HERO = {
  overview: ['Overview: from words to connections', 'How many words (m) and classes (n) are in the pool, and how directed pairs N(N−1) grow from them. Compare pool sizes and see each class\'s share of capacity.'],
  matrix: ['Channel Matrix: every class-to-class connection', 'Each cell is one directed channel, source class → target class. Pick a cell to read its relation, compatible ✓ and strained ✗ word pairs, and the reason each fails.'],
  graph: ['Flow Graph: the class network', 'Classes are nodes and channels are edges. Rank, layer and filter the network, then hover or click a node or edge to inspect its pairs.'],
  words: ['Word Explorer: trace a word', 'Look up a word to see its classes (◆ = more than one), its incoming and outgoing connections, and how much of each channel is documented versus possible.'],
  data: ['Data: assumptions, reasons and your own pairs', 'What the sample covers, what each ✓ / ✗ reason means, and how to export or import your own word pairs using the same classes and status values.']
};

function setTab(id) {
  if (!TABS.includes(id)) id = 'overview';
  state.tab = id;
  document.querySelectorAll('[data-panel]').forEach((p) => p.classList.toggle('hidden', p.dataset.panel !== id));
  document.querySelectorAll('.tab-btn').forEach((b) => {
    const on = b.dataset.tab === id;
    b.className = 'tab-btn shrink-0 px-4 py-2.5 text-sm font-medium border-b-2 transition ' + (on ? 'border-sky-400 text-white' : 'border-transparent text-slate-400 hover:text-slate-200');
    b.setAttribute('aria-selected', on);
  });
  history.replaceState(null, '', '#' + id);
  if (id === 'graph') resizeCanvas();
}

function showClass(c) {
  state.memberClass = c;
  $('member-class').value = c;
  renderMembers();
  setTab('words');
}

function renderSel() {
  const box = $('selbar');
  box.replaceChildren();
  box.append(el('span', 'text-[11px] uppercase tracking-wider text-slate-400 font-semibold', 'Selected'));
  const ch = el('span', 'font-mono-num text-sky-200', `${label(state.src)} → ${label(state.tgt)}`);
  box.append(ch, jumpBtn('Matrix', () => setTab('matrix')), jumpBtn('Flow Graph', () => setTab('graph')));
  if (state.word) {
    box.append(el('span', 'text-slate-600', '|'), el('span', 'font-mono-num text-white', 'word: ' + state.word), jumpBtn('Trace in Word Explorer', () => showWord(state.word, true)));
  }
}

function renderInspector() { ['inspector', 'graph-inspector'].forEach((id) => buildInspector($(id))); }

function buildInspector(box) {
  const key = channelKey(state.src, state.tgt);
  const ch = CHANNELS[key];
  const { compatible, strained } = channelSample(key);
  const cov = channelCoverage(key);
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
  box.append(h, sub);
  if (ch.licensed === false) box.append(el('div', 'text-[11px] text-amber-300 mt-1', 'These classes are not normally adjacent, so this channel documents strained pairs only.'));
  box.append(facts, cols);
  const jumps = el('div', 'flex flex-wrap gap-2 mt-3');
  jumps.append(jumpBtn('Open in Flow Graph', () => setTab('graph')), jumpBtn('Open in Channel Matrix', () => setTab('matrix')));
  for (const c of new Set([state.src, state.tgt])) jumps.append(jumpBtn(`Word Explorer: ${CLASS_META[c].shortLabel}`, () => showClass(c)));
  box.append(jumps);
  box.append(el('div', 'text-[11px] text-slate-500 mt-3', `Same raw capacity treats every pair alike; the lists above are the curated part of this channel (${inv.size} distinct words).`));
}

function showWord(w, scroll) {
  state.word = w;
  $('word-search').value = w;
  const box = $('word-detail');
  box.replaceChildren();
  const info = DATASET.words.get(w.toLowerCase().trim());
  if (!info) { if (w) box.append(el('div', 'text-slate-500', (IS_CUSTOM ? 'Not in the loaded data.' : 'Not in the sample dataset.'))); return; }
  const head = el('div', 'flex flex-wrap items-center gap-2 mb-2');
  head.append(el('span', 'text-base font-bold text-white', info.word));
  for (const c of CLASS_ORDER) if (info.classes.has(c)) {
    const t = el('span', 'px-2 py-0.5 rounded-full border text-[10px]', CLASS_META[c].shortLabel);
    t.style.color = CLASS_META[c].color; t.style.borderColor = CLASS_META[c].borderSoft; t.style.background = CLASS_META[c].bgSoft;
    head.append(t);
  }
  box.append(head);
  const wj = el('div', 'flex flex-wrap gap-2 mb-2');
  for (const c of CLASS_ORDER) if (info.classes.has(c)) {
    wj.append(jumpBtn(`Show ${CLASS_META[c].shortLabel} in Flow Graph`, () => { select(c, c); setTab('graph'); }));
    wj.append(jumpBtn(`List ${CLASS_META[c].shortLabel} members`, () => showClass(c)));
  }
  box.append(wj);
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
  if (scroll) setTab('words');
  renderSel();
}

function renderMembers() {
  const box = $('members');
  box.replaceChildren();
  for (const cls of CLASS_ORDER) {
    if (state.memberClass !== 'all' && state.memberClass !== cls) continue;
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
    tr.addEventListener('click', () => { select(s, t); setTab('matrix'); });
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
const POS = DEFAULT_POSITIONS;
const graphNodes = Object.fromEntries(CLASS_ORDER.map((c) => [c, { nx: POS[c].x, ny: POS[c].y, px: 0, py: 0, r: 30 }]));
let dragging = null, moved = false, pickSource = true, pulsePhase = 0, pulses = true;
let hoverEdge = null, hoverNode = null, edgeGeom = [];
const tip = $('graph-tip');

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
  graphNodes[dragging].nx = Math.max(30, Math.min(w - 30, p.x)) / Math.max(1, w);
  graphNodes[dragging].ny = Math.max(30, Math.min(h - 40, p.y)) / Math.max(1, h);
}
function pointerUp() {
  if (dragging && !moved) {
    if (pickSource) { state.src = dragging; pickSource = false; select(state.src, state.tgt); }
    else { pickSource = true; select(state.src, dragging); }
    $('graph-inspector').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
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
  return { sx, sy, cx, cy, ex, ey };
}

function edgeLabel(key) {
  const { compatible, strained } = channelSample(key);
  const ex = state.status === 'bad' && strained.length ? strained[0] : compatible[0];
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
  const ranks = rankClasses(state.rank, state.counts);
  const fit = Math.max(0.62, Math.min(1, w / 640, h / 400));
  for (const c of CLASS_ORDER) {
    const n = graphNodes[c];
    n.r = 22 + Math.max(0, Math.min(1, Math.log10(state.counts[c] + 10) / Math.log10(2400010))) * 16;
    n.r *= fit;
    n.px = Math.max(n.r + 8, Math.min(w - n.r - 8, n.nx * w)); n.py = Math.max(n.r + 14, Math.min(h - n.r - 24, n.ny * h));
  }

  const focusedKey = channelKey(state.src, state.tgt);
  let idx = 0;
  edgeGeom = [];
  for (const s of CLASS_ORDER) {
    if (!state.layers[s] || (state.srcFilter !== 'all' && state.srcFilter !== s)) continue;
    for (const t of CLASS_ORDER) {
      if (!state.layers[t] || s === t || (state.tgtFilter !== 'all' && state.tgtFilter !== t)) continue;
      const key = channelKey(s, t);
      const smp = channelSample(key);
      if ((state.status === 'ok' && !smp.compatible.length) || (state.status === 'bad' && !smp.strained.length)) continue;
      const isFocused = key === focusedKey;
      const isHover = hoverEdge === key;
      const touches = s === state.src || t === state.tgt;
      const tint = state.status === 'ok' ? '52, 211, 153' : state.status === 'bad' ? '251, 113, 133' : '100, 116, 139';
      let o = { strokeColor: `rgba(${tint}, ${state.status === 'all' ? 0.22 : 0.4})`, lineWidth: 1.1, pulseAlpha: 0.25, pulseColor: CLASS_META[s].color, label: null };
      if (touches) o = { ...o, strokeColor: state.status === 'all' ? 'rgba(148, 163, 184, 0.45)' : `rgba(${tint}, 0.7)`, lineWidth: 1.6, pulseAlpha: 0.5 };
      if (isHover) o = { ...o, strokeColor: '#fbbf24', lineWidth: 2.6, pulseAlpha: 0.8 };
      if (isFocused) o = { strokeColor: '#38bdf8', lineWidth: 3, pulseAlpha: 0.95, pulseColor: '#7dd3fc', label: edgeLabel(key) };
      const g = drawCurvedDirectedEdge(graphNodes[s].px, graphNodes[s].py, graphNodes[t].px, graphNodes[t].py, graphNodes[s].r, graphNodes[t].r,
        { ...o, curveDir: CLASS_ORDER.indexOf(s) < CLASS_ORDER.indexOf(t) ? 1 : -1, phaseOffset: (idx * 0.13) % 1, isFocused });
      edgeGeom.push({ key, s, t, ...g });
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
    if (active && c === hoverNode) { ctx.beginPath(); ctx.arc(n.px, n.py, n.r + 4, 0, Math.PI * 2); ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.5; ctx.stroke(); }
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
    const bx = n.px + n.r * 0.75, by = n.py - n.r * 0.75;
    ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fillStyle = '#1e293b'; ctx.fill();
    ctx.strokeStyle = meta.color; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#e2e8f0'; ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.fillText('#' + ranks[c], bx, by);
    ctx.restore();
  }

  $('canvas-focus').textContent = `Focus: ${state.src} → ${state.tgt}`;
  $('graph-caption').textContent = `Focus: ${label(state.src)} → ${label(state.tgt)} · raw ${formatInt(channelPairCapacity(state.counts, state.src, state.tgt))} pairs · ${edgeLabel(focusedKey)}`;
  if (pulses) pulsePhase = (pulsePhase + 0.0055) % 1;
}

// ---------- Hover / click on edges and nodes ----------
function nodeAt(p) {
  for (const c of CLASS_ORDER) {
    const n = graphNodes[c];
    if (state.layers[c] && Math.hypot(p.x - n.px, p.y - n.py) <= n.r + 4) return c;
  }
  return null;
}

function edgeAt(p) {
  let best = null, bestD = 9;
  for (const g of edgeGeom) {
    for (let i = 0; i <= 20; i++) {
      const t = i / 20, it = 1 - t;
      const x = it * it * g.sx + 2 * it * t * g.cx + t * t * g.ex, y = it * it * g.sy + 2 * it * t * g.cy + t * t * g.ey;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = g.key; }
    }
  }
  return best;
}

function tipPair(c) {
  const r = el('div', 'flex gap-1 ' + (c.compatible ? 'text-emerald-300' : 'text-rose-300'));
  r.append(el('span', 'font-semibold shrink-0', `${c.a} → ${c.b} ${c.compatible ? '✓' : '✗'}`), el('span', 'text-slate-400', (c.compatible ? '' : `${MISMATCH_TYPES[c.mismatch]}: `) + c.note));
  return r;
}

function showTip(p) {
  tip.replaceChildren();
  if (hoverNode) {
    const c = hoverNode, st = stats().perClass[c];
    const out = DATASET.connections.filter((x) => x.src === c), inn = DATASET.connections.filter((x) => x.tgt === c);
    tip.append(el('div', 'font-bold text-white', label(c)), el('div', 'text-slate-400', CLASS_META[c].roleNote),
      el('div', 'text-slate-300 font-mono-num mt-1', `nᵢ ${formatInt(state.counts[c])} · out ${formatCompact(st.totalOut)} · rank #${rankClasses(state.rank, state.counts)[c]} by ${RANK_METRICS[state.rank]}`),
      el('div', 'text-slate-300 font-mono-num', `documented: ${out.length} out · ${inn.length} in · ${DATASET.counts[c]} words in data`));
  } else if (hoverEdge) {
    const ch = CHANNELS[hoverEdge], [s, t] = hoverEdge.split('_to_'), { compatible, strained } = channelSample(hoverEdge);
    tip.append(el('div', 'font-bold text-white', `${label(s)} → ${label(t)}`), el('div', 'text-slate-400', `${RELATIONS[ch.relation]} · ${ch.meaning}`),
      el('div', 'text-slate-300 font-mono-num my-1', `raw ${formatInt(channelPairCapacity(state.counts, s, t))} · documented ${compatible.length}✓ ${strained.length}✗`));
    const shown = state.status === 'bad' ? [...strained.slice(0, 4)] : state.status === 'ok' ? compatible.slice(0, 4) : [...compatible.slice(0, 2), ...strained.slice(0, 2)];
    shown.forEach((c) => tip.append(tipPair(c)));
    tip.append(el('div', 'text-[10px] text-slate-500 mt-1', 'Click to open in the inspector'));
  } else { tip.classList.add('hidden'); return; }
  tip.classList.remove('hidden');
  const w = canvas.clientWidth, h = canvas.clientHeight;
  tip.style.left = Math.min(p.x + 14, Math.max(0, w - tip.offsetWidth - 6)) + 'px';
  tip.style.top = Math.min(p.y + 14, Math.max(0, h - tip.offsetHeight - 6)) + 'px';
}

canvas.addEventListener('mousemove', (e) => {
  if (dragging) { tip.classList.add('hidden'); return; }
  const p = pointer(e);
  hoverNode = nodeAt(p);
  hoverEdge = hoverNode ? null : edgeAt(p);
  canvas.style.cursor = hoverNode || hoverEdge ? 'pointer' : 'default';
  showTip(p);
});
canvas.addEventListener('mouseleave', () => { hoverNode = null; hoverEdge = null; tip.classList.add('hidden'); });
canvas.addEventListener('click', (e) => {
  const p = pointer(e);
  if (nodeAt(p)) return;
  const k = edgeAt(p);
  if (k) { const [a, b] = k.split('_to_'); select(a, b); $('graph-inspector').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
});

function loop() { drawGraph(); requestAnimationFrame(loop); }

function renderLayers() {
  const box = $('layer-toggles');
  box.replaceChildren();
  for (const g of GROUPS) {
    const all = g.classes.every((c) => state.layers[c]);
    const b = el('button', (all ? ON : OFF) + ' !px-2 !py-1', g.label);
    b.type = 'button';
    b.addEventListener('click', () => { g.classes.forEach((c) => { state.layers[c] = !all; }); renderLayers(); });
    box.append(b);
  }
  box.append(el('span', 'text-slate-600 px-1', '|'));
  for (const c of CLASS_ORDER) {
    const b = el('button', (state.layers[c] ? ON : OFF) + ' !px-2 !py-1', CLASS_META[c].shortLabel);
    b.type = 'button';
    b.addEventListener('click', () => { state.layers[c] = !state.layers[c]; renderLayers(); });
    box.append(b);
  }
}

function selectEl(id, opts, key, after = renderFilters) {
  const sel = $(id);
  sel.replaceChildren();
  for (const [v, t] of opts) { const o = el('option', '', t); o.value = v; sel.append(o); }
  sel.value = state[key];
  sel.addEventListener('change', () => { state[key] = sel.value; after(); });
}

function renderFilters() {
  const bs = $('status-filter');
  bs.replaceChildren();
  for (const [v, t] of [['all', 'All channels'], ['ok', 'Has compatible ✓'], ['bad', 'Has strained ✗']]) {
    const b = el('button', (state.status === v ? ON : OFF) + ' !px-2 !py-1', t);
    b.type = 'button';
    b.addEventListener('click', () => { state.status = v; renderFilters(); });
    bs.append(b);
  }
  const rb = $('rank-metric');
  rb.replaceChildren();
  for (const [v, t] of Object.entries(RANK_METRICS)) {
    const b = el('button', (state.rank === v ? ON : OFF) + ' !px-2 !py-1', t);
    b.type = 'button';
    b.addEventListener('click', () => { state.rank = v; renderFilters(); });
    rb.append(b);
  }
}

// Layer rows: connectors on top, core in the middle, modifiers below; x-order follows the chosen rank.
function layoutByRank() {
  const ranks = rankClasses(state.rank, state.counts);
  const rows = [0.14, 0.48, 0.84];
  GROUPS.forEach((g, i) => {
    const ordered = [...g.classes].sort((a, b) => ranks[a] - ranks[b]);
    ordered.forEach((c, j) => { graphNodes[c].nx = (j + 1) / (ordered.length + 1) * 0.92 + 0.04; graphNodes[c].ny = rows[i]; });
  });
}

// ---------- Custom data ----------
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function refreshData() {
  state.word = '';
  renderAll(); renderMembers(); renderCoverage(); showWord(''); renderSel(); renderMultiExamples();
  const dl = $('word-list');
  dl.replaceChildren();
  [...DATASET.words.keys()].sort().forEach((w) => { const o = document.createElement('option'); o.value = w; dl.append(o); });
}

function renderDerived() { renderKpis(); renderTable(); renderLadder(); renderMatrix(); renderInspector(); }
function renderAll() { renderPresets(); renderControls(); renderDerived(); }

$('btn-matrix-raw').addEventListener('click', () => { state.matrixMode = 'raw'; renderMatrix(); });
$('btn-matrix-doc').addEventListener('click', () => { state.matrixMode = 'doc'; renderMatrix(); });
$('btn-pulse').addEventListener('click', (e) => { pulses = !pulses; e.target.textContent = 'Flow pulses: ' + (pulses ? 'ON' : 'OFF'); });
selectEl('filter-src', [['all', 'Any source'], ...CLASS_ORDER.map((c) => [c, label(c)])], 'srcFilter');
selectEl('filter-tgt', [['all', 'Any target'], ...CLASS_ORDER.map((c) => [c, label(c)])], 'tgtFilter');
$('btn-clear-filters').addEventListener('click', () => {
  Object.assign(state, { srcFilter: 'all', tgtFilter: 'all', status: 'all' });
  CLASS_ORDER.forEach((c) => { state.layers[c] = true; });
  $('filter-src').value = 'all'; $('filter-tgt').value = 'all'; renderFilters(); renderLayers();
});
$('btn-rank-layout').addEventListener('click', layoutByRank);
$('btn-export-json').addEventListener('click', () => download('all-spark-connections.json', exportJSON(), 'application/json'));
$('btn-export-csv').addEventListener('click', () => download('all-spark-connections.csv', exportCSV(), 'text/csv'));
$('btn-restore').addEventListener('click', () => location.reload());
$('file-import').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const { rows, errors } = parseCustom(await f.text());
  const msg = $('import-msg');
  if (!rows.length) { msg.textContent = errors.slice(0, 3).join(' · '); msg.className = 'text-[11px] text-rose-300'; return; }
  loadCustom(rows);
  state.preset = 'sample'; state.counts = { ...PRESETS.sample.counts };
  refreshData();
  msg.textContent = `Loaded ${f.name}`;
  const sum = $('import-summary');
  const affected = [...new Set(rows.flatMap((r) => [r[0], r[1]]))].map((c) => CLASS_META[c].shortLabel);
  sum.replaceChildren(
    el('div', 'text-emerald-300', `Loaded ${rows.length} rows · ${DATASET.m} words · ${DATASET.connections.length} unique pairs`),
    el('div', errors.length ? 'text-amber-300' : 'text-slate-400', `Skipped/invalid: ${errors.length}${errors.length ? ' — ' + errors.slice(0, 3).join(' · ') : ''}`),
    el('div', 'text-slate-300', `Classes affected (${affected.length}): ${affected.join(', ')}`));
  sum.classList.remove('hidden');
  msg.className = 'text-[11px] ' + (errors.length ? 'text-amber-300' : 'text-emerald-300');
  $('btn-restore').classList.remove('hidden');
  e.target.value = '';
});
$('btn-reset-graph').addEventListener('click', () => { for (const c of CLASS_ORDER) { graphNodes[c].nx = POS[c].x; graphNodes[c].ny = POS[c].y; } });
$('word-search').addEventListener('input', (e) => showWord(e.target.value));
const dl = $('word-list');
[...DATASET.words.keys()].sort().forEach((w) => { const o = document.createElement('option'); o.value = w; dl.append(o); });
window.addEventListener('resize', resizeCanvas);

const DEFS = {
  grammar: 'The word classes do not combine in this order or form (e.g. "the very").',
  selectional: 'The head restricts what it can take: "apologise" needs a human subject.',
  collocation: 'Grammatical and meaningful, but not the idiomatic pairing: "heavy rain", not "strong rain".',
  semantic: 'The meanings clash or have no recognisable relation.',
  context: 'Fits only in another register or figurative context.',
  derivation: 'The word family lacks that form: "happily", not "goodly".',
  order: 'The words are valid but the order is fixed the other way.'
};
const defs = $('reason-defs');
for (const [k, t] of Object.entries(MISMATCH_TYPES)) { const d = el('div', 'rounded-lg border border-rose-500/30 bg-rose-500/5 p-2'); d.append(el('div', 'font-semibold text-rose-300', `✗ ${t}`), el('div', 'text-slate-400', DEFS[k] || '')); defs.append(d); }
{ const d = el('div', 'rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2'); d.append(el('div', 'font-semibold text-emerald-300', '✓ Compatible'), el('div', 'text-slate-400', 'Grammatical, meaningful and idiomatic in the documented sense; a curated judgement, not a measured rate.')); defs.prepend(d); }
for (const [k, t] of Object.entries(RELATIONS)) { const d = el('div', 'rounded-lg border border-slate-700 bg-slate-900/60 p-2'); d.append(el('div', 'font-semibold text-sky-200', `Relation: ${t}`)); defs.append(d); }
const mrole = el('div', 'rounded-lg border border-amber-400/30 bg-amber-400/5 p-2'); mrole.append(el('div', 'font-semibold text-amber-300', '◆ Multi-role word'), el('div', 'text-slate-400', 'A surface form that holds more than one class in the data, e.g. light, to, that.')); defs.append(mrole);
document.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
window.addEventListener('hashchange', () => setTab(location.hash.slice(1)));

selectEl('mx-src', [['all', 'Any source'], ...CLASS_ORDER.map((c) => [c, label(c)])], 'mxSrc', () => { renderMatrix(); });
selectEl('mx-tgt', [['all', 'Any target'], ...CLASS_ORDER.map((c) => [c, label(c)])], 'mxTgt', () => { renderMatrix(); });
selectEl('member-class', [['all', 'All classes'], ...CLASS_ORDER.map((c) => [c, label(c)])], 'memberClass', () => renderMembers());
const smap = $('status-map');
const mrow = (a, b) => { const tr = el('tr', 'border-t border-slate-800'); tr.append(el('td', 'py-1.5', a), el('td', 'font-mono-num', b)); smap.append(tr); };
mrow('compatible ✓', 'ok');
const UI_REASON = { grammar: 'grammar', selectional: 'selectional restriction', collocation: 'collocation', semantic: 'semantics', context: 'context', derivation: 'derivation', order: 'order' };
for (const k of Object.keys(MISMATCH_TYPES)) mrow(`strained ✗ — ${UI_REASON[k]}`, k);
function renderMultiExamples() {
  const pref = ['light', 'fast', 'do', 'have', 'to', 'that', 'can'].filter((w) => DATASET.multiRole.includes(w));
  const list = [...new Set([...pref, ...DATASET.multiRole])].slice(0, 6);
  $('multi-examples').textContent = !list.length ? 'none in the loaded data' : list.map((w) => `${w} (${[...DATASET.words.get(w).classes].map((c) => CLASS_META[c].shortLabel.toLowerCase()).join('/')})`).join(', ');
}
renderMultiExamples();
renderAll(); renderMembers(); renderCoverage(); renderLayers(); renderFilters(); renderMatrixFilters(); showWord('light'); renderSel(); setTab(location.hash.slice(1));
resizeCanvas();
requestAnimationFrame(loop);
