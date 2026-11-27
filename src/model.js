export const CLASS_ORDER = ['stopword', 'noun', 'verb', 'adjective', 'adverb'];

export const CLASS_META = {
  stopword: { label: 'Stopwords / Function', shortLabel: 'Stopwords', color: '#38bdf8', bgSoft: 'rgba(56, 189, 248, 0.14)', borderSoft: 'rgba(56, 189, 248, 0.35)', sampleWord: 'the / to / on', roleNote: 'Closed grammatical set (~100–400 core words); acts as high-frequency structural glue.' },
  noun: { label: 'Nouns', shortLabel: 'Nouns', color: '#34d399', bgSoft: 'rgba(52, 211, 153, 0.14)', borderSoft: 'rgba(52, 211, 153, 0.35)', sampleWord: 'liquidity / signal', roleNote: 'Largest open entity & concept pool; dominates quadratic and cross-class link capacity.' },
  verb: { label: 'Verbs', shortLabel: 'Verbs', color: '#c084fc', bgSoft: 'rgba(192, 132, 252, 0.14)', borderSoft: 'rgba(192, 132, 252, 0.35)', sampleWord: 'rely / rose / filter', roleNote: 'Action, event, and state predicates creating directional relational edges between entities.' },
  adjective: { label: 'Adjectives', shortLabel: 'Adjectives', color: '#fbbf24', bgSoft: 'rgba(251, 191, 36, 0.14)', borderSoft: 'rgba(251, 191, 36, 0.35)', sampleWord: 'tight / volatile', roleNote: 'Attribute & qualifier words branching off nouns to narrow states, kinds, and degrees.' },
  adverb: { label: 'Adverbs', shortLabel: 'Adverbs', color: '#fb7185', bgSoft: 'rgba(251, 113, 133, 0.14)', borderSoft: 'rgba(251, 113, 133, 0.35)', sampleWord: 'sharply / very', roleNote: 'Modulates verbs, adjectives, and clauses by manner, intensity, time, or stance.' }
};

const G = 'grammatical_pair';
const C = 'collocation_pair';
const L = 'lexical_definition_link';

// Keyed "<source>_to_<target>"
export const CHANNEL_SPECS = {
  stopword_to_stopword: { pair: 'to → the', kind: G, desc: 'Chains function words such as prepositions, articles, or particles in sequence.' },
  stopword_to_noun: { pair: 'the → signal', kind: G, desc: 'Determiners and prepositions introduce and frame entity or concept nouns.' },
  stopword_to_verb: { pair: 'to → filter', kind: G, desc: 'Infinitive markers or auxiliaries link directly into verb predicates.' },
  stopword_to_adjective: { pair: 'as → high', kind: G, desc: 'Comparative or framing function words introduce descriptive attributes.' },
  stopword_to_adverb: { pair: 'for → now', kind: G, desc: 'Prepositional or discourse function words anchor temporal or degree modifiers.' },

  noun_to_stopword: { pair: 'signal → of', kind: G, desc: 'Connects a noun outward into prepositional or clausal structure.' },
  noun_to_noun: { pair: 'credit → spread', kind: C, desc: 'Pairs two nouns into compound concepts, domain terms, or entity clusters.' },
  noun_to_verb: { pair: 'market → shifts', kind: C, desc: 'Links a subject/agent noun to an action or state-change verb.' },
  noun_to_adjective: { pair: 'gold → golden', kind: L, desc: 'Connects an entity noun to its corresponding attribute or quality word.' },
  noun_to_adverb: { pair: 'day → daily', kind: L, desc: 'Links a temporal or conceptual noun to its adverbial counterpart.' },

  verb_to_stopword: { pair: 'rely → on', kind: G, desc: 'Forms phrasal verbs and required prepositional attachments.' },
  verb_to_noun: { pair: 'drive → growth', kind: C, desc: 'Connects an action/predicate verb to its object, target, or outcome noun.' },
  verb_to_verb: { pair: 'help → build', kind: G, desc: 'Links a governing verb to a complement or serial verb action.' },
  verb_to_adjective: { pair: 'stay → calm', kind: C, desc: 'Links copular or state verbs to resulting adjective attributes.' },
  verb_to_adverb: { pair: 'rise → sharply', kind: C, desc: 'Attaches manner, rate, or degree adverbs directly to action verbs.' },

  adjective_to_stopword: { pair: 'high → in', kind: G, desc: 'Connects an adjective to a following preposition or complement marker.' },
  adjective_to_noun: { pair: 'tight → liquidity', kind: C, desc: 'Applies a descriptive attribute directly to a target entity noun.' },
  adjective_to_verb: { pair: 'clear → clarify', kind: L, desc: 'Links an adjective quality to its derivational or lexical verb form.' },
  adjective_to_adjective: { pair: 'dark → blue', kind: C, desc: 'Combines two adjectives to refine shade, contrast, or compound quality.' },
  adjective_to_adverb: { pair: 'sharp → sharply', kind: L, desc: 'Connects an adjective base to its derived manner adverb.' },

  adverb_to_stopword: { pair: 'right → in', kind: G, desc: 'Focuses or sharpens a following preposition or conjunction.' },
  adverb_to_noun: { pair: 'only → models', kind: G, desc: 'Focusing or limiting adverbs scope over a noun phrase.' },
  adverb_to_verb: { pair: 'sharply → rose', kind: C, desc: 'Pre-verbal or clause-level adverbs modulate action dynamics.' },
  adverb_to_adjective: { pair: 'very → volatile', kind: C, desc: 'Degree/intensifier adverbs scale the strength of an adjective.' },
  adverb_to_adverb: { pair: 'very → quickly', kind: G, desc: 'Stacks degree or frequency adverbs onto another adverb.' }
};

const SLIDER_DEFAULT = { noun: 120000, adjective: 60000, verb: 60000, adverb: 25000, stopword: 1000 };

export const PRESETS = {
  '60k': { name: '60k All Spark Baseline', counts: { noun: 32000, adjective: 12000, verb: 12000, adverb: 3750, stopword: 250 }, maxSlider: SLIDER_DEFAULT },
  '25k': { name: 'Core Working Lexicon (~25k)', counts: { noun: 13500, adjective: 5000, verb: 4800, adverb: 1500, stopword: 200 }, maxSlider: SLIDER_DEFAULT },
  '500k': { name: 'Unabridged Lexicon Scale (~500k)', counts: { noun: 275000, adjective: 105000, verb: 85000, adverb: 34600, stopword: 400 }, maxSlider: { noun: 400000, adjective: 180000, verb: 150000, adverb: 60000, stopword: 1000 } }
};

export const PARAM_BASELINE = 2.4e12; // 60k lexicon, order 3, 128d, 0.0042% density

export function formatInt(num) {
  return Math.round(num).toLocaleString('en-US');
}

export function formatCompact(num) {
  if (num >= 1e15) return (num / 1e15).toFixed(2) + 'Q';
  if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
  if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(1) + 'K';
  return String(Math.round(num));
}

/**
 * @param counts word count per class
 * @param params { sparsityPercent1000 (42 => 0.0042%), order (1-5), subspaceDim }
 */
export function computeNetworkStats(counts, params) {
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

  const realizedDensity = params.sparsityPercent1000 / 1e6;
  const realizedEdges = Math.round(totalNetworkPairs * realizedDensity);

  // Calibrated so the 60k preset at order 3 / 128d / 0.0042% lands on 2.40T.
  const orderFactor = Math.pow(3.4, params.order - 3);
  const widthFactor = params.subspaceDim / 128;
  const activePoolFactor = Math.pow(N / 60000, 0.58);
  const densityFactor = 0.65 + (params.sparsityPercent1000 / 42) * 0.35;
  const estimatedParams = PARAM_BASELINE * orderFactor * widthFactor * activePoolFactor * densityFactor;

  return { N, totalNetworkPairs, perClass, realizedDensity, realizedEdges, estimatedParams };
}

export function channelPairCapacity(counts, src, tgt) {
  const a = counts[src];
  if (src === tgt) return a > 1 ? a * (a - 1) : 0;
  return a * counts[tgt];
}
