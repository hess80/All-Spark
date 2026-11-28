import { CHANNELS, SENSE_NOTES } from './data.js?v=3';

export const CLASS_ORDER = ['stopword', 'noun', 'verb', 'adjective', 'adverb'];

export const CLASS_META = {
  stopword: { label: 'Function words', shortLabel: 'Function', color: '#38bdf8', bgSoft: 'rgba(56, 189, 248, 0.14)', borderSoft: 'rgba(56, 189, 248, 0.35)', sampleWord: 'the / to / on', roleNote: 'Articles, prepositions, auxiliaries: closed set that glues phrases.' },
  noun: { label: 'Nouns', shortLabel: 'Nouns', color: '#34d399', bgSoft: 'rgba(52, 211, 153, 0.14)', borderSoft: 'rgba(52, 211, 153, 0.35)', sampleWord: 'liquidity / signal', roleNote: 'Things, people, places and ideas; the largest open class.' },
  verb: { label: 'Verbs', shortLabel: 'Verbs', color: '#c084fc', bgSoft: 'rgba(192, 132, 252, 0.14)', borderSoft: 'rgba(192, 132, 252, 0.35)', sampleWord: 'rely / rose / filter', roleNote: 'Actions, events and states.' },
  adjective: { label: 'Adjectives', shortLabel: 'Adjectives', color: '#fbbf24', bgSoft: 'rgba(251, 191, 36, 0.14)', borderSoft: 'rgba(251, 191, 36, 0.35)', sampleWord: 'tight / volatile', roleNote: 'Qualities, kinds and degrees of nouns.' },
  adverb: { label: 'Adverbs', shortLabel: 'Adverbs', color: '#fb7185', bgSoft: 'rgba(251, 113, 133, 0.14)', borderSoft: 'rgba(251, 113, 133, 0.35)', sampleWord: 'sharply / very', roleNote: 'How, when or how much: manner, time, degree.' }
};

const LARGE = { noun: 120000, adjective: 60000, verb: 60000, adverb: 25000, stopword: 1000 };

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

export const DATASET = buildDataset();

export function channelSample(key) {
  const conns = DATASET.connections.filter((c) => c.channel === key);
  return { compatible: conns.filter((c) => c.compatible), strained: conns.filter((c) => !c.compatible) };
}

export const PRESETS = {
  sample: { name: 'Sample dataset', counts: { ...DATASET.counts }, maxSlider: { noun: 200, adjective: 200, verb: 200, adverb: 200, stopword: 200 } },
  '25k': { name: 'Reference pool (~25k)', counts: { noun: 13500, adjective: 5000, verb: 4800, adverb: 1500, stopword: 200 }, maxSlider: LARGE },
  '60k': { name: 'Reference pool (~60k)', counts: { noun: 32000, adjective: 12000, verb: 12000, adverb: 3750, stopword: 250 }, maxSlider: LARGE },
  '500k': { name: 'Reference pool (~500k)', counts: { noun: 275000, adjective: 105000, verb: 85000, adverb: 34600, stopword: 400 }, maxSlider: { noun: 400000, adjective: 180000, verb: 150000, adverb: 60000, stopword: 1000 } },
  '2m': { name: 'Full-scale pool (~2M)', counts: { noun: 1100000, adjective: 420000, verb: 340000, adverb: 138000, stopword: 2000 }, maxSlider: { noun: 2500000, adjective: 1000000, verb: 800000, adverb: 300000, stopword: 5000 } }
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
