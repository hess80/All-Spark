import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASS_ORDER, CHANNEL_SPECS, PRESETS, computeNetworkStats, channelPairCapacity } from '../src/model.js';

const defaults = { sparsityPercent1000: 42, order: 3, subspaceDim: 128 };

test('60k baseline matches the document figures', () => {
  const s = computeNetworkStats(PRESETS['60k'].counts, defaults);
  assert.equal(s.N, 60000);
  assert.equal(s.totalNetworkPairs, 3_599_940_000);
  assert.equal(s.perClass.noun.totalOut, 1_919_968_000);
  assert.equal(s.realizedEdges, 151197);
  assert.ok(Math.abs(s.estimatedParams - 2.4e12) < 1);
});

test('per-class outgoing links sum to the network total', () => {
  for (const key of Object.keys(PRESETS)) {
    const s = computeNetworkStats(PRESETS[key].counts, defaults);
    const sum = CLASS_ORDER.reduce((a, c) => a + s.perClass[c].totalOut, 0);
    assert.equal(sum, s.totalNetworkPairs);
    for (const c of CLASS_ORDER) {
      assert.equal(s.perClass[c].within + s.perClass[c].crossOut, s.perClass[c].totalOut);
    }
  }
});

test('channel matrix covers all 25 channels and sums to total pairs', () => {
  const counts = PRESETS['25k'].counts;
  let sum = 0;
  let n = 0;
  for (const s of CLASS_ORDER) for (const t of CLASS_ORDER) {
    assert.ok(CHANNEL_SPECS[`${s}_to_${t}`]);
    sum += channelPairCapacity(counts, s, t);
    n++;
  }
  assert.equal(n, 25);
  assert.equal(sum, computeNetworkStats(counts, defaults).totalNetworkPairs);
});
