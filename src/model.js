import { CHANNELS, SENSE_NOTES, CLASS_IDS, MISMATCH_TYPES } from './data.js?v=11';

export const CLASS_ORDER = CLASS_IDS;

const soft = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')}, ${a})`;
const cm = (label, shortLabel, color, sampleWord, roleNote) => ({ label, shortLabel, color, bgSoft: soft(color, 0.14), borderSoft: soft(color, 0.35), sampleWord, roleNote });

export const CLASS_META = {
  determiner: cm('Determiners', 'Determiners', '#38bdf8', 'the / my / some', 'Articles, demonstratives, possessives and quantifiers that introduce and specify a noun.'),
  pronoun: cm('Pronouns', 'Pronouns', '#f472b6', 'she / someone / this', 'Stand-ins for noun phrases; case and agreement restrict what they combine with.'),
  noun: cm('Nouns', 'Nouns', '#34d399', 'liquidity / signal', 'Things, people, places and ideas; the largest open class.'),
  verb: cm('Verbs', 'Verbs', '#c084fc', 'rely / rose / filter', 'Actions, events and states; transitivity decides which objects fit.'),
  auxiliary: cm('Auxiliaries / modals', 'Auxiliaries', '#818cf8', 'can / will / have', 'Helping verbs that carry tense, aspect, voice and modality alongside a main verb.'),
  adjective: cm('Adjectives', 'Adjectives', '#fbbf24', 'tight / volatile', 'Qualities, kinds and degrees of nouns.'),
  adverb: cm('Adverbs', 'Adverbs', '#fb7185', 'sharply / very', 'How, when or how much: manner, time, degree.'),
  preposition: cm('Prepositions', 'Prepositions', '#2dd4bf', 'in / on / for', 'Relational heads that link a noun phrase to the rest of the clause.'),
  conjunction: cm('Conjunctions', 'Conjunctions', '#fb923c', 'and / but / because', 'Coordinators and subordinators that connect words, phrases and clauses.')
};

// Structural layers used by the graph: closed-class connectors, the core pair, and modifiers.
export const GROUPS = [
  { id: 'closed', label: 'Closed-class connectors', classes: ['determiner', 'pronoun', 'preposition', 'conjunction', 'auxiliary'] },
  { id: 'core', label: 'Core: noun + verb', classes: ['noun', 'verb'] },
  { id: 'modifiers', label: 'Modifiers', classes: ['adjective', 'adverb'] }
];

// Default graph layout: connectors on top, noun/verb in the middle, modifiers below.
export const DEFAULT_POSITIONS = {
  determiner: { x: 0.11, y: 0.14 }, pronoun: { x: 0.31, y: 0.1 }, preposition: { x: 0.55, y: 0.1 }, conjunction: { x: 0.8, y: 0.14 },
  noun: { x: 0.28, y: 0.46 }, verb: { x: 0.6, y: 0.46 }, auxiliary: { x: 0.88, y: 0.48 },
  adjective: { x: 0.24, y: 0.84 }, adverb: { x: 0.7, y: 0.84 }
};

const CLOSED_MAX = 1000;
const LARGE = { noun: 120000, adjective: 60000, verb: 60000, adverb: 25000, determiner: CLOSED_MAX, pronoun: CLOSED_MAX, preposition: CLOSED_MAX, conjunction: CLOSED_MAX, auxiliary: CLOSED_MAX };
// Reference pools keep the same total N as before; the closed-class remainder is split by an assumed share (not corpus-derived).
const closed = (det, pron, prep, conj, aux) => ({ determiner: det, pronoun: pron, preposition: prep, conjunction: conj, auxiliary: aux });

// ---------- Sample dataset (derived from data.js) ----------
export const channelKey = (s, t) => `${s}_to_${t}`;

export function buildDataset(channels = CHANNELS) {
  const words = new Map(); // word -> { word, classes:Set, out:[], in:[] }
  const connections = [];
  const touch = (w, cls) => {
    if (!words.has(w)) words.set(w, { word: w, classes: new Set(), out: [], in: [] });
    words.get(w).classes.add(cls);
    return words.get(w);
  };
  for (const s of CLASS_ORDER) {
    for (const t of CLASS_ORDER) {
      const ch = channels[channelKey(s, t)];
      for (const [a, b, status, note] of ch.pairs) {
        const conn = { channel: channelKey(s, t), src: s, tgt: t, a, b, compatible: status === 'ok', mismatch: status === 'ok' ? null : status, note };
        connections.push(conn);
        touch(a, s).out.push(conn);
        touch(b, t).in.push(conn);
      }
    }
  }
  const members = Object.fromEntries(CLASS_ORDER.map((c) => [c, []]));
  for (const w of words.values()) for (const c of w.classes) members[c].push(w.word);
  for (const c of CLASS_ORDER) members[c].sort();
  const counts = Object.fromEntries(CLASS_ORDER.map((c) => [c, members[c].length]));
  const multiRole = [...words.values()].filter((w) => w.classes.size > 1).map((w) => w.word).sort();
  return { words, connections, members, counts, multiRole, m: words.size, memberships: CLASS_ORDER.reduce((a, c) => a + counts[c], 0) };
}

export let DATASET = buildDataset();
export let IS_CUSTOM = false;

export function channelSample(key) {
  const conns = DATASET.connections.filter((c) => c.channel === key);
  return { compatible: conns.filter((c) => c.compatible), strained: conns.filter((c) => !c.compatible) };
}

export const PRESETS = {
  sample: { name: 'Sample dataset', counts: { ...DATASET.counts }, maxSlider: Object.fromEntries(CLASS_ORDER.map((c) => [c, 200])) },
  '25k': { name: 'Reference pool (~25k)', counts: { noun: 13500, adjective: 5000, verb: 4800, adverb: 1500, ...closed(35, 50, 75, 20, 20) }, maxSlider: LARGE },
  '60k': { name: 'Reference pool (~60k)', counts: { noun: 32000, adjective: 12000, verb: 12000, adverb: 3750, ...closed(40, 60, 90, 30, 30) }, maxSlider: LARGE },
  '500k': { name: 'Reference pool (~500k)', counts: { noun: 275000, adjective: 105000, verb: 85000, adverb: 34600, ...closed(60, 100, 150, 50, 40) }, maxSlider: { noun: 400000, adjective: 180000, verb: 150000, adverb: 60000, determiner: CLOSED_MAX, pronoun: CLOSED_MAX, preposition: CLOSED_MAX, conjunction: CLOSED_MAX, auxiliary: CLOSED_MAX } },
  '2m': { name: 'Full-scale pool (~2M)', counts: { noun: 1100000, adjective: 420000, verb: 340000, adverb: 138000, ...closed(300, 400, 700, 300, 300) }, maxSlider: { noun: 2500000, adjective: 1000000, verb: 800000, adverb: 300000, determiner: 5000, pronoun: 5000, preposition: 5000, conjunction: 5000, auxiliary: 5000 } }
};

export function senseNotes(word) {
  return SENSE_NOTES[word] || null;
}

// ---------- Formatting ----------
export const formatInt = (n) => Math.round(n).toLocaleString('en-US');

export function formatCompact(num) {
  if (num >= 1e15) return (num / 1e15).toFixed(2) + 'Q';
  if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
  if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(1) + 'K';
  return String(Math.round(num));
}

// ---------- Raw combinatorics (pure counting) ----------
export function computeNetworkStats(counts) {
  const N = CLASS_ORDER.reduce((acc, cls) => acc + counts[cls], 0);
  const totalNetworkPairs = N > 1 ? N * (N - 1) : 0;
  const perClass = {};
  for (const cls of CLASS_ORDER) {
    const ni = counts[cls];
    const totalOut = ni * Math.max(0, N - 1);
    perClass[cls] = {
      ni,
      within: ni > 1 ? ni * (ni - 1) : 0,
      crossOut: ni * Math.max(0, N - ni),
      totalOut,
      share: totalNetworkPairs > 0 ? (totalOut / totalNetworkPairs) * 100 : 0
    };
  }
  return { N, totalNetworkPairs, perClass };
}

export function channelPairCapacity(counts, src, tgt) {
  const a = counts[src];
  if (src === tgt) return a > 1 ? a * (a - 1) : 0;
  return a * counts[tgt];
}

/** Documented coverage of a channel in the sample dataset: documented pairs / possible pairs. */
export function channelCoverage(key) {
  const [src, tgt] = key.split('_to_');
  const possible = channelPairCapacity(DATASET.counts, src, tgt);
  const { compatible, strained } = channelSample(key);
  return { possible, compatible: compatible.length, strained: strained.length, share: possible ? (compatible.length / possible) * 100 : 0 };
}

// ---------- Graph ranking ----------
export const RANK_METRICS = {
  pool: 'Pool size nᵢ',
  out: 'Raw out-links nᵢ(N−1)',
  documented: 'Documented pairs (out + in)'
};

export function classMetric(cls, metric, counts) {
  if (metric === 'pool') return counts[cls];
  if (metric === 'out') return computeNetworkStats(counts).perClass[cls].totalOut;
  return DATASET.connections.filter((c) => c.src === cls || c.tgt === cls).length;
}

/** Map of class -> rank (1 = highest) by the chosen metric; ties keep taxonomy order. */
export function rankClasses(metric, counts) {
  const sorted = [...CLASS_ORDER].sort((a, b) => classMetric(b, metric, counts) - classMetric(a, metric, counts));
  return Object.fromEntries(sorted.map((c, i) => [c, i + 1]));
}

// ---------- Custom data: export / import ----------
const CSV_HEADER = ['source_class', 'target_class', 'word_a', 'word_b', 'status', 'note'];

export function exportRows() {
  return DATASET.connections.map((c) => [c.src, c.tgt, c.a, c.b, c.compatible ? 'ok' : c.mismatch, c.note]);
}

export function exportJSON() {
  const channels = {};
  for (const c of DATASET.connections) (channels[c.channel] ||= { pairs: [] }).pairs.push([c.a, c.b, c.compatible ? 'ok' : c.mismatch, c.note]);
  return JSON.stringify({ format: 'all-spark/1', classes: CLASS_ORDER, mismatchKeys: Object.keys(MISMATCH_TYPES), channels }, null, 2);
}

const csvCell = (v) => (/[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
export function exportCSV() {
  return [CSV_HEADER, ...exportRows()].map((r) => r.map(csvCell).join(',')).join('\n');
}

function parseCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some((c) => c.trim())) rows.push(row); row = []; }
    else cell += ch;
  }
  row.push(cell); if (row.some((c) => c.trim())) rows.push(row);
  return rows;
}

/** Parse JSON (export format) or CSV text into validated rows; returns { rows, errors }. */
export function parseCustom(text) {
  const raw = [], errors = [];
  const t = text.trim();
  if (t.startsWith('{') || t.startsWith('[')) {
    let j;
    try { j = JSON.parse(t); } catch (e) { return { rows: [], errors: ['Invalid JSON: ' + e.message] }; }
    if (Array.isArray(j)) j.forEach((r) => raw.push([r.source_class, r.target_class, r.word_a, r.word_b, r.status, r.note]));
    else for (const [k, ch] of Object.entries(j.channels || {})) {
      const [s, tg] = k.split('_to_');
      for (const p of ch.pairs || []) raw.push([s, tg, p[0], p[1], p[2], p[3]]);
    }
  } else {
    const rows = parseCSV(t);
    if (rows.length && rows[0][0].trim().toLowerCase() === CSV_HEADER[0]) rows.shift();
    raw.push(...rows);
  }
  const rows = [];
  raw.forEach((r, i) => {
    const [s, tg, a, b, status, note] = r.map((v) => (v == null ? '' : String(v).trim()));
    const where = `row ${i + 1}`;
    if (!CLASS_ORDER.includes(s) || !CLASS_ORDER.includes(tg)) return errors.push(`${where}: unknown class "${s}" → "${tg}"`);
    if (!a || !b) return errors.push(`${where}: both words are required`);
    if (status !== 'ok' && !MISMATCH_TYPES[status]) return errors.push(`${where}: status must be ok or one of ${Object.keys(MISMATCH_TYPES).join(', ')}`);
    rows.push([s, tg, a.toLowerCase(), b.toLowerCase(), status, note || (status === 'ok' ? 'user-supplied' : MISMATCH_TYPES[status])]);
  });
  if (!rows.length && !errors.length) errors.push('No rows found');
  return { rows, errors };
}

/** Replace the dataset with user rows, reusing the same 81 channel definitions and class rules. */
export function loadCustom(rows) {
  const ch = Object.fromEntries(Object.entries(CHANNELS).map(([k, c]) => [k, { ...c, pairs: [] }]));
  const seen = new Set();
  for (const [s, t, a, b, status, note] of rows) {
    const id = `${s}|${t}|${a}|${b}`;
    if (seen.has(id)) continue;
    seen.add(id);
    ch[channelKey(s, t)].pairs.push([a, b, status, note]);
  }
  DATASET = buildDataset(ch);
  IS_CUSTOM = true;
  PRESETS.sample.counts = { ...DATASET.counts };
  PRESETS.sample.name = 'Custom data';
}
