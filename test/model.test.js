import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASS_ORDER, DATASET, PRESETS, computeNetworkStats, channelPairCapacity, channelCoverage, channelKey, buildDataset } from '../src/model.js?v=4';
import { CHANNELS, MISMATCH_TYPES, RELATIONS } from '../src/data.js?v=4';

test('raw pair counts follow n_i(N-1) and sum to N(N-1)', () => {
  const s = computeNetworkStats(PRESETS['60k'].counts);
  assert.equal(s.N, 60000);
  assert.equal(s.totalNetworkPairs, 3_599_940_000);
  assert.equal(s.perClass.noun.totalOut, 1_919_968_000);
  for (const key of Object.keys(PRESETS)) {
    const st = computeNetworkStats(PRESETS[key].counts);
    assert.equal(CLASS_ORDER.reduce((a, c) => a + st.perClass[c].totalOut, 0), st.totalNetworkPairs);
  }
});

test('the 81 channels (n²) cover every class pair and sum to total pairs', () => {
  const counts = DATASET.counts;
  let sum = 0;
  for (const s of CLASS_ORDER) for (const t of CLASS_ORDER) {
    assert.ok(CHANNELS[channelKey(s, t)], `${s}->${t}`);
    sum += channelPairCapacity(counts, s, t);
  }
  assert.equal(Object.keys(CHANNELS).length, CLASS_ORDER.length ** 2);
  assert.equal(CLASS_ORDER.length, 9);
  assert.equal(sum, computeNetworkStats(counts).totalNetworkPairs);
});

test('channel data is well formed with compatible and strained examples', () => {
  for (const [k, ch] of Object.entries(CHANNELS)) {
    assert.ok(RELATIONS[ch.relation], k);
    const ok = ch.pairs.filter((p) => p[2] === 'ok');
    const bad = ch.pairs.filter((p) => p[2] !== 'ok');
    assert.ok(bad.length >= 2 && (ok.length >= 2 || ch.licensed === false), k);
    for (const [a, b, status, note] of ch.pairs) {
      assert.ok(a === a.toLowerCase() && b === b.toLowerCase() && note, `${k}: ${a} ${b}`);
      assert.ok(status === 'ok' || MISMATCH_TYPES[status], `${k}: ${status}`);
    }
    const seen = new Set(ch.pairs.map((p) => p[0] + '>' + p[1]));
    assert.equal(seen.size, ch.pairs.length, `${k} duplicate pair`);
  }
});

test('word-to-class traceability: memberships and connections are consistent', () => {
  assert.equal(DATASET.connections.length, Object.values(CHANNELS).reduce((a, c) => a + c.pairs.length, 0));
  assert.equal(DATASET.memberships, [...DATASET.words.values()].reduce((a, w) => a + w.classes.size, 0));
  assert.ok(DATASET.m < DATASET.memberships, 'some words must hold several roles');
  for (const w of ['light', 'fast', 'so', 'water']) assert.ok(DATASET.words.get(w).classes.size > 1, w);
  let out = 0, inn = 0;
  for (const w of DATASET.words.values()) { out += w.out.length; inn += w.in.length; }
  assert.equal(out, DATASET.connections.length);
  assert.equal(inn, DATASET.connections.length);
});

test('buildDataset derives classes from channel slots', () => {
  const empty = Object.fromEntries(Object.keys(CHANNELS).map((k) => [k, { pairs: [] }]));
  const d = buildDataset({ ...empty, noun_to_verb: { pairs: [['water', 'flows', 'ok', 'x']] }, verb_to_noun: { pairs: [['water', 'plants', 'ok', 'y']] } });
  assert.deepEqual([...d.words.get('water').classes].sort(), ['noun', 'verb']);
  assert.equal(d.m, 3);
});

test('coverage is documented compatible pairs over possible pairs in the sample', () => {
  const c = channelCoverage('adjective_to_noun');
  assert.equal(c.possible, DATASET.counts.adjective * DATASET.counts.noun);
  assert.equal(c.compatible, 5);
  assert.equal(c.strained, 3);
  assert.ok(c.share > 0 && c.share < 100);
});
