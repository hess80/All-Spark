import {
  CLASS_ORDER, CLASS_META, CHANNEL_SPECS, PRESETS,
  formatInt, formatCompact, computeNetworkStats, channelPairCapacity
} from './model.js';

const $ = (id) => document.getElementById(id);

const state = {
  counts: { ...PRESETS['60k'].counts },
  maxCounts: { ...PRESETS['60k'].maxSlider },
  selectedSource: 'adjective',
  selectedTarget: 'noun',
  matrixMode: 'possible',
  activeLayers: Object.fromEntries(CLASS_ORDER.map((c) => [c, true])),
  pulsesEnabled: true,
  sparsityPercent1000: 42,
  order: 3,
  subspaceDim: 128
};

const BTN_ON = 'bg-sky-500/20 text-sky-200 border border-sky-400/40 hover:bg-sky-500/30';
const BTN_OFF = 'bg-slate-800/90 text-slate-300 border border-slate-700 hover:border-slate-500 hover:text-white';
const BTN_BASE = 'px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer';
const MATRIX_ON = 'px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 cursor-pointer transition';
const MATRIX_OFF = 'px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700 hover:border-slate-500 cursor-pointer transition';

let lastStats = null;

function currentStats() {
  return computeNetworkStats(state.counts, state);
}

// ---------- Controls ----------
function renderClassControls() {
  const grid = $('class-controls-grid');
  grid.innerHTML = '';

  for (const cls of CLASS_ORDER) {
    const meta = CLASS_META[cls];
    const val = state.counts[cls];
    const maxVal = state.maxCounts[cls];

    const card = document.createElement('div');
    card.className = 'rounded-xl bg-[#090d16] border border-slate-800 p-3.5 space-y-2.5';
    card.style.borderTopWidth = '3px';
    card.style.borderTopColor = meta.color;
    card.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <label for="num-${cls}" class="text-xs font-semibold text-white flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full" style="background:${meta.color}"></span>${meta.shortLabel}
        </label>
        <input id="num-${cls}" type="number" min="1" max="${maxVal * 2}" step="50" value="${val}"
          class="w-24 px-2 py-1 text-right text-xs font-mono-num bg-slate-900 text-white border border-slate-700 rounded-md focus:outline-none focus:border-sky-400" />
      </div>
      <input id="slider-${cls}" type="range" min="1" max="${maxVal}" step="${cls === 'stopword' ? 5 : 100}" value="${Math.min(val, maxVal)}" class="spark-slider" />
      <div class="text-[11px] text-slate-400 leading-snug">${meta.roleNote}</div>`;
    grid.appendChild(card);

    const sliderEl = card.querySelector(`#slider-${cls}`);
    const numEl = card.querySelector(`#num-${cls}`);

    sliderEl.addEventListener('input', (e) => {
      const next = Math.max(1, parseInt(e.target.value, 10) || 1);
      state.counts[cls] = next;
      numEl.value = String(next);
      syncPresetHighlight(null);
      updateAll();
    });

    numEl.addEventListener('change', (e) => {
      const parsed = parseInt(e.target.value, 10);
      const next = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
      state.counts[cls] = next;
      if (next > state.maxCounts[cls]) {
        state.maxCounts[cls] = Math.ceil(next * 1.25);
        sliderEl.max = String(state.maxCounts[cls]);
      }
      sliderEl.value = String(next);
      numEl.value = String(next);
      syncPresetHighlight(null);
      updateAll();
    });
  }
}

function syncPresetHighlight(activeKey) {
  for (const key of Object.keys(PRESETS)) {
    $(`preset-${key}`).className = `preset-btn ${BTN_BASE} ${key === activeKey ? BTN_ON : BTN_OFF}`;
  }
}

function applyPreset(key) {
  state.counts = { ...PRESETS[key].counts };
  state.maxCounts = { ...PRESETS[key].maxSlider };
  renderClassControls();
  syncPresetHighlight(key);
  updateAll();
}

// ---------- Table ----------
function renderAllSparkTable(stats) {
  const tbody = $('all-spark-tbody');
  tbody.innerHTML = '';
  let sumWithin = 0, sumCross = 0, sumOut = 0;

  for (const cls of CLASS_ORDER) {
    const meta = CLASS_META[cls];
    const r = stats.perClass[cls];
    sumWithin += r.within;
    sumCross += r.crossOut;
    sumOut += r.totalOut;

    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-800/40 transition-colors';
    tr.innerHTML = `
      <td class="py-3 px-3.5">
        <div class="flex items-center gap-2.5">
          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${meta.color}"></span>
          <div>
            <div class="font-semibold text-white">${meta.label}</div>
            <div class="text-[11px] font-mono-num text-slate-400">${meta.sampleWord}</div>
          </div>
        </div>
      </td>
      <td class="py-3 px-3.5 text-right font-mono-num font-medium text-slate-200">${formatInt(r.ni)}</td>
      <td class="py-3 px-3.5 text-right font-mono-num text-slate-300">${formatInt(r.within)}</td>
      <td class="py-3 px-3.5 text-right font-mono-num text-slate-300">${formatInt(r.crossOut)}</td>
      <td class="py-3 px-3.5 text-right font-mono-num font-semibold text-white">${formatInt(r.totalOut)}</td>
      <td class="py-3 px-3.5 text-right font-mono-num">
        <div class="inline-flex items-center gap-2 justify-end">
          <div class="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden hidden sm:block">
            <div class="h-full rounded-full" style="width:${Math.min(100, r.share).toFixed(1)}%; background:${meta.color}"></div>
          </div>
          <span class="text-slate-200">${r.share.toFixed(1)}%</span>
        </div>
      </td>`;
    tbody.appendChild(tr);
  }

  $('all-spark-tfoot').innerHTML = `
    <tr>
      <td class="py-3 px-3.5 text-white">Network Total (N)</td>
      <td class="py-3 px-3.5 text-right font-mono-num text-sky-300">${formatInt(stats.N)}</td>
      <td class="py-3 px-3.5 text-right font-mono-num text-slate-200">${formatInt(sumWithin)}</td>
      <td class="py-3 px-3.5 text-right font-mono-num text-slate-200">${formatInt(sumCross)}</td>
      <td class="py-3 px-3.5 text-right font-mono-num text-emerald-300">${formatInt(sumOut)}</td>
      <td class="py-3 px-3.5 text-right font-mono-num text-slate-200">100.0%</td>
    </tr>`;
}

// ---------- Matrix & inspector ----------
function matrixValue(src, tgt, stats) {
  const raw = channelPairCapacity(state.counts, src, tgt);
  return state.matrixMode === 'active' ? Math.round(raw * stats.realizedDensity) : raw;
}

function renderChannelMatrix(stats) {
  const container = $('channel-matrix-grid');
  container.innerHTML = '';

  let maxVal = 1;
  for (const s of CLASS_ORDER) for (const t of CLASS_ORDER) maxVal = Math.max(maxVal, matrixValue(s, t, stats));

  const header = document.createElement('div');
  header.className = 'grid grid-cols-6 gap-1.5 items-center text-[11px] font-mono-num text-slate-400';
  header.innerHTML = '<div class="px-1.5 py-1 text-slate-500">SRC \\ TGT</div>' +
    CLASS_ORDER.map((t) => `<div class="px-1.5 py-1 text-center font-semibold truncate" style="color:${CLASS_META[t].color}">${CLASS_META[t].shortLabel}</div>`).join('');
  container.appendChild(header);

  for (const src of CLASS_ORDER) {
    const sMeta = CLASS_META[src];
    const row = document.createElement('div');
    row.className = 'grid grid-cols-6 gap-1.5 items-center';

    const label = document.createElement('div');
    label.className = 'px-1.5 py-2 text-[11px] font-mono-num font-semibold truncate flex items-center gap-1.5';
    label.style.color = sMeta.color;
    label.innerHTML = `<span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${sMeta.color}"></span>${sMeta.shortLabel}`;
    row.appendChild(label);

    for (const tgt of CLASS_ORDER) {
      const spec = CHANNEL_SPECS[`${src}_to_${tgt}`];
      const val = matrixValue(src, tgt, stats);
      const selected = state.selectedSource === src && state.selectedTarget === tgt;
      const ratio = val > 0 ? Math.log10(val + 1) / Math.log10(maxVal + 1) : 0;
      const alpha = Math.max(0.06, Math.min(0.42, ratio * 0.42));

      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'w-full py-2 px-1 rounded-lg border text-center font-mono-num transition cursor-pointer flex flex-col items-center justify-center ' +
        (selected ? 'border-sky-400 ring-2 ring-sky-400/40 text-white font-semibold' : 'border-slate-800 hover:border-slate-600 text-slate-200');
      cell.style.backgroundColor = selected ? 'rgba(56, 189, 248, 0.24)' : `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
      cell.title = `${src} → ${tgt}: ${formatInt(val)} (${spec.pair})`;
      cell.innerHTML = `<span class="text-[11px] leading-tight">${formatCompact(val)}</span>
        <span class="text-[9px] text-slate-400 truncate max-w-full mt-0.5">${spec.pair.replace(/\s/g, '')}</span>`;

      cell.addEventListener('click', () => {
        state.selectedSource = src;
        state.selectedTarget = tgt;
        state.activeLayers[src] = true;
        state.activeLayers[tgt] = true;
        renderLayerToggles();
        renderChannelMatrix(lastStats);
        renderChannelInspector(lastStats);
      });
      row.appendChild(cell);
    }
    container.appendChild(row);
  }
}

function renderChannelInspector(stats) {
  const { selectedSource: s, selectedTarget: t } = state;
  const spec = CHANNEL_SPECS[`${s}_to_${t}`];
  const rawCap = channelPairCapacity(state.counts, s, t);
  const activeCap = Math.round(rawCap * stats.realizedDensity);

  $('inspector-channel-title').textContent = `${s} → ${t}`;
  $('inspector-relation-badge').textContent = spec.kind;
  $('inspector-sample-pair').textContent = spec.pair;
  $('inspector-pair-count').textContent = state.matrixMode === 'active'
    ? `${formatInt(activeCap)} active (of ${formatCompact(rawCap)})`
    : `${formatInt(rawCap)} pairs`;
  $('inspector-channel-desc').textContent = spec.desc;
  $('canvas-active-channel-label').textContent = `Focus: ${s} → ${t} (${spec.pair})`;
}

function renderLayerToggles() {
  const container = $('layer-toggles');
  container.innerHTML = '';
  for (const cls of CLASS_ORDER) {
    const meta = CLASS_META[cls];
    const active = state.activeLayers[cls];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer flex items-center gap-1.5 ' +
      (active ? 'text-white' : 'bg-slate-900/70 text-slate-500 border-slate-800 hover:text-slate-300');
    if (active) {
      btn.style.backgroundColor = meta.bgSoft;
      btn.style.borderColor = meta.borderSoft;
    }
    btn.innerHTML = `<span class="w-2 h-2 rounded-full" style="background:${active ? meta.color : '#475569'}"></span>${meta.shortLabel}`;
    btn.addEventListener('click', () => {
      state.activeLayers[cls] = !state.activeLayers[cls];
      renderLayerToggles();
    });
    container.appendChild(btn);
  }
}

function setMatrixMode(mode) {
  state.matrixMode = mode;
  $('matrix-mode-badge').textContent = mode === 'possible' ? 'View: Possible Links (n_A × n_B)' : 'View: Est. Realized Edges';
  $('btn-matrix-possible').className = mode === 'possible' ? MATRIX_ON : MATRIX_OFF;
  $('btn-matrix-active').className = mode === 'active' ? MATRIX_ON : MATRIX_OFF;
  updateAll();
}

// ---------- KPIs ----------
function updateKPIsAndScaling(stats) {
  const noun = stats.perClass.noun;
  const nounShare = stats.N > 0 ? (noun.ni / stats.N) * 100 : 0;
  const nounLinkShare = stats.totalNetworkPairs > 0 ? (noun.totalOut / stats.totalNetworkPairs) * 100 : 0;

  $('kpi-total-words').textContent = formatInt(stats.N);
  $('kpi-noun-share').textContent = `Nouns hold ${nounShare.toFixed(1)}% of lexical pool`;
  $('kpi-total-pairs').textContent = formatInt(stats.totalNetworkPairs);
  $('kpi-noun-out').textContent = formatInt(noun.totalOut);
  $('kpi-noun-link-share').textContent = `${nounLinkShare.toFixed(1)}% of all directed word links`;

  const paramsT = stats.estimatedParams / 1e12;
  $('kpi-param-scale').textContent = paramsT >= 1 ? `${paramsT.toFixed(2)}T params` : `${(stats.estimatedParams / 1e9).toFixed(1)}B params`;
  const densityStr = `${(stats.realizedDensity * 100).toFixed(4)}%`;
  $('kpi-sparsity-note').textContent = `Active syntactic/semantic density: ${densityStr}`;

  $('val-sparsity').textContent = densityStr;
  $('val-order').textContent = `Order ${state.order} (${state.order}-hop interaction)`;
  $('val-width').textContent = `${state.subspaceDim}d subspace`;
  $('param-readout-pill').textContent = paramsT >= 1
    ? `~${paramsT.toFixed(2)} Trillion Parameters`
    : `~${(stats.estimatedParams / 1e9).toFixed(0)} Billion Parameters`;
  $('metric-realized-edges').textContent = formatInt(stats.realizedEdges);
  $('metric-candidate-space').textContent = `${formatCompact(stats.totalNetworkPairs)} pairs`;

  const el = $('metric-trillion-status');
  const base = 'ml-1.5 font-mono-num font-semibold ';
  if (paramsT >= 1.8 && paramsT <= 3.5) {
    el.textContent = 'In 2T–3T Target Band';
    el.className = base + 'text-emerald-300';
  } else if (paramsT < 1.8) {
    el.textContent = `Sub-2T Regime (${paramsT.toFixed(2)}T)`;
    el.className = base + 'text-sky-300';
  } else {
    el.textContent = `Super-3T Regime (${paramsT.toFixed(2)}T)`;
    el.className = base + 'text-amber-300';
  }
}

// ---------- Canvas graph ----------
const canvas = $('spark-graph-canvas');
const ctx = canvas.getContext('2d');

const DEFAULT_POSITIONS = {
  stopword: { x: 0.17, y: 0.26 },
  noun: { x: 0.50, y: 0.22 },
  verb: { x: 0.82, y: 0.36 },
  adjective: { x: 0.72, y: 0.78 },
  adverb: { x: 0.28, y: 0.76 }
};

const graphNodes = {};
for (const cls of CLASS_ORDER) {
  graphNodes[cls] = { nx: DEFAULT_POSITIONS[cls].x, ny: DEFAULT_POSITIONS[cls].y, px: 0, py: 0, r: 30 };
}

let draggingNodeId = null;
let pulsePhase = 0;

function resetGraphPositions() {
  for (const cls of CLASS_ORDER) {
    graphNodes[cls].nx = DEFAULT_POSITIONS[cls].x;
    graphNodes[cls].ny = DEFAULT_POSITIONS[cls].y;
  }
}

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function getCanvasPoint(evt) {
  const rect = canvas.getBoundingClientRect();
  const src = evt.touches && evt.touches.length ? evt.touches[0] : evt;
  return { x: src.clientX - rect.left, y: src.clientY - rect.top };
}

function handlePointerDown(evt) {
  const pt = getCanvasPoint(evt);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  for (const cls of CLASS_ORDER) {
    const n = graphNodes[cls];
    if (Math.hypot(pt.x - n.nx * w, pt.y - n.ny * h) <= n.r + 10) {
      draggingNodeId = cls;
      break;
    }
  }
}

function handlePointerMove(evt) {
  if (!draggingNodeId) return;
  const pt = getCanvasPoint(evt);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const x = Math.max(64, Math.min(w - 64, pt.x));
  const y = Math.max(56, Math.min(h - 56, pt.y));
  graphNodes[draggingNodeId].nx = x / Math.max(1, w);
  graphNodes[draggingNodeId].ny = y / Math.max(1, h);
}

canvas.addEventListener('mousedown', handlePointerDown);
window.addEventListener('mousemove', handlePointerMove);
window.addEventListener('mouseup', () => { draggingNodeId = null; });
canvas.addEventListener('touchstart', handlePointerDown, { passive: true });
window.addEventListener('touchmove', (e) => {
  if (draggingNodeId) {
    e.preventDefault();
    handlePointerMove(e);
  }
}, { passive: false });
window.addEventListener('touchend', () => { draggingNodeId = null; });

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

  if (state.pulsesEnabled && o.pulseAlpha > 0.05) {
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

function renderGraphFrame() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(30, 41, 59, 0.35)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < w; gx += 36) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
  for (let gy = 0; gy < h; gy += 36) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

  for (const cls of CLASS_ORDER) {
    const n = graphNodes[cls];
    const scale = Math.log10(state.counts[cls] + 10) / Math.log10(400010);
    n.r = 24 + Math.max(0, Math.min(1, scale)) * 18;
    n.px = n.nx * w;
    n.py = n.ny * h;
  }

  const focusedKey = `${state.selectedSource}_to_${state.selectedTarget}`;
  let edgeIdx = 0;
  for (const src of CLASS_ORDER) {
    if (!state.activeLayers[src]) continue;
    for (const tgt of CLASS_ORDER) {
      if (!state.activeLayers[tgt] || src === tgt) continue;
      const key = `${src}_to_${tgt}`;
      const isFocused = key === focusedKey;
      const touches = src === state.selectedSource || tgt === state.selectedTarget;

      let o = { strokeColor: 'rgba(100, 116, 139, 0.22)', lineWidth: 1.1, pulseAlpha: 0.25, pulseColor: CLASS_META[src].color, label: null };
      if (isFocused) o = { strokeColor: '#38bdf8', lineWidth: 3, pulseAlpha: 0.95, pulseColor: '#7dd3fc', label: CHANNEL_SPECS[key].pair };
      else if (touches) o = { ...o, strokeColor: 'rgba(148, 163, 184, 0.45)', lineWidth: 1.6, pulseAlpha: 0.5 };

      drawCurvedDirectedEdge(
        graphNodes[src].px, graphNodes[src].py, graphNodes[tgt].px, graphNodes[tgt].py,
        graphNodes[src].r, graphNodes[tgt].r,
        { ...o, curveDir: CLASS_ORDER.indexOf(src) < CLASS_ORDER.indexOf(tgt) ? 1 : -1, phaseOffset: (edgeIdx * 0.13) % 1, isFocused }
      );
      edgeIdx++;
    }
  }

  if (state.selectedSource === state.selectedTarget && state.activeLayers[state.selectedSource]) {
    const n = graphNodes[state.selectedSource];
    ctx.save();
    ctx.beginPath();
    ctx.arc(n.px, n.py - n.r - 12, 12, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#e0f2fe';
    ctx.textAlign = 'center';
    ctx.fillText(`self: ${CHANNEL_SPECS[focusedKey].pair}`, n.px, n.py - n.r - 28);
    ctx.restore();
  }

  for (const cls of CLASS_ORDER) {
    const meta = CLASS_META[cls];
    const n = graphNodes[cls];
    const active = state.activeLayers[cls];
    const focus = cls === state.selectedSource || cls === state.selectedTarget;

    ctx.save();
    ctx.globalAlpha = active ? 1 : 0.35;
    if (active && focus) {
      ctx.beginPath();
      ctx.arc(n.px, n.py, n.r + 7, 0, Math.PI * 2);
      ctx.fillStyle = meta.bgSoft;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(n.px, n.py, n.r, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.lineWidth = focus ? 3 : 2;
    ctx.strokeStyle = meta.color;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px Inter, sans-serif';
    ctx.fillText(meta.shortLabel, n.px, n.py - 5);
    ctx.fillStyle = meta.color;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText(formatCompact(state.counts[cls]), n.px, n.py + 8);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillText(`out: ${formatCompact(lastStats.perClass[cls].totalOut)}`, n.px, n.py + n.r + 13);
    ctx.restore();
  }

  if (state.pulsesEnabled) pulsePhase = (pulsePhase + 0.0055) % 1;
  requestAnimationFrame(renderGraphFrame);
}

// ---------- Wiring ----------
function updateAll() {
  const stats = currentStats();
  lastStats = stats;
  updateKPIsAndScaling(stats);
  renderAllSparkTable(stats);
  renderChannelMatrix(stats);
  renderChannelInspector(stats);
}

for (const key of Object.keys(PRESETS)) $(`preset-${key}`).addEventListener('click', () => applyPreset(key));
$('btn-matrix-possible').addEventListener('click', () => setMatrixMode('possible'));
$('btn-matrix-active').addEventListener('click', () => setMatrixMode('active'));
$('btn-toggle-pulse').addEventListener('click', (e) => {
  state.pulsesEnabled = !state.pulsesEnabled;
  e.currentTarget.textContent = state.pulsesEnabled ? 'Flow Pulses: ON' : 'Flow Pulses: OFF';
});
$('btn-reset-graph').addEventListener('click', resetGraphPositions);

$('slider-sparsity').addEventListener('input', (e) => { state.sparsityPercent1000 = parseInt(e.target.value, 10) || 1; updateAll(); });
$('slider-order').addEventListener('input', (e) => { state.order = parseInt(e.target.value, 10) || 1; updateAll(); });
$('slider-width').addEventListener('input', (e) => { state.subspaceDim = parseInt(e.target.value, 10) || 32; updateAll(); });

window.addEventListener('resize', resizeCanvas);

renderClassControls();
renderLayerToggles();
syncPresetHighlight('60k');
setMatrixMode('possible');
resizeCanvas();
requestAnimationFrame(renderGraphFrame);
