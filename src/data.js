import { CHANNEL_META, EXTRA_PAIRS } from './data-extra.js?v=11';

// SAMPLE DATASET (hand-curated, illustrative; not extracted from a corpus).
//
// Structure
//   CHANNELS[<source>_to_<target>] = { relation, meaning, pairs: [...] }
//   pair = [sourceWord, targetWord, 'ok', note]                 compatible connection
//        | [sourceWord, targetWord, <MISMATCH key>, reason]     strained connection
//
// The lexicon (m words) and each word's class memberships are DERIVED from the
// pairs: a word belongs to a class if it appears in that class's slot of a
// channel. A word that appears under several classes is a multi-role word.
// Words are surface forms (e.g. "rose", "rise" are separate entries).
// Pairs are a curated sample, not an exhaustive list: counts of documented
// pairs are lower bounds of what real usage contains.

export const MISMATCH_TYPES = {
  grammar: 'Grammar pattern',
  selectional: 'Selectional mismatch',
  collocation: 'Unidiomatic collocation',
  semantic: 'Semantic clash',
  context: 'Context / register shift',
  derivation: 'Gap in word family',
  order: 'Word-order rule'
};

export const RELATIONS = {
  grammatical: 'Grammatical pattern',
  collocation: 'Collocation',
  derivational: 'Word-family link'
};

// Extra senses/roles noted for polysemous words (shown in the word profile).
export const SENSE_NOTES = {
  light: { adjective: 'low weight: a light bag', noun: 'illumination: turn on the light', verb: 'ignite: light a candle', adverb: 'with little luggage: travel light' },
  fast: { adjective: 'quick: a fast car', adverb: 'quickly: drives fast' },
  water: { noun: 'the liquid', verb: 'supply with liquid: water the plants' },
  rose: { verb: 'past of rise: prices rose', noun: 'a flower' },
  so: { adverb: 'to such a degree: so tired, so slowly', conjunction: 'result or purpose: it rained, so we left; so that' },
  to: { preposition: 'direction or recipient: to them', auxiliary: 'infinitive marker: to help (a particle in traditional grammar; grouped with auxiliaries here because no particle class is modelled)' },
  as: { adverb: 'degree: as tall', conjunction: 'as if, as though', preposition: 'role: as a teacher' },
  that: { conjunction: 'complement clause: think that', determiner: 'demonstrative: that dog', pronoun: 'demonstrative or relative: that one' },
  both: { determiner: 'quantifier: both my friends', conjunction: 'correlative with and: both … and' },
  have: { auxiliary: 'perfect marker: have been', verb: 'possess: have a car' },
  one: { pronoun: 'substitute word: the red one', noun: 'the number' },
  her: { pronoun: 'object case: help her', determiner: 'possessive: her book' },
  well: { adverb: 'in a good way: plays well', adjective: 'healthy: feels well', noun: 'a water source' },
  only: { adverb: 'focus: only experts' },
  clear: { adjective: 'unobstructed / plain', verb: 'remove obstacles: clear the road' },
  paper: { noun: 'material or document', verb: 'cover with paper', adjective: 'as modifier: paper bag' }
};

const R = { g: 'grammatical', c: 'collocation', d: 'derivational' };

const LEGACY = {
  stopword_to_stopword: { relation: R.g, meaning: 'Function words chain into fixed frames (phrasal prepositions, conjunction pairs).', pairs: [
    ['out', 'of', 'ok', 'phrasal preposition'], ['because', 'of', 'ok', 'complex preposition'], ['as', 'if', 'ok', 'conjunction pair'],
    ['the', 'of', 'grammar', 'a determiner needs a noun phrase, not a preposition'], ['of', 'to', 'grammar', 'two prepositions in a row only occur in fixed frames']] },
  stopword_to_noun: { relation: R.g, meaning: 'Determiners and prepositions introduce a noun and fix its reference or quantity.', pairs: [
    ['the', 'signal', 'ok', 'definite article + count noun'], ['my', 'friend', 'ok', 'possessive determiner'], ['some', 'advice', 'ok', 'quantifier for uncountable noun'],
    ['a', 'advice', 'grammar', '"advice" is uncountable, so no "a"'], ['an', 'university', 'grammar', 'a/an follows sound: "a university"']] },
  stopword_to_verb: { relation: R.g, meaning: 'Modals, auxiliaries and "to" lead into a verb and shape tense, ability or obligation.', pairs: [
    ['can', 'filter', 'ok', 'modal + base verb'], ['will', 'rise', 'ok', 'future modal + base verb'], ['to', 'help', 'ok', 'infinitive marker'],
    ['will', 'rises', 'grammar', 'after a modal the verb stays in base form'], ['must', 'rose', 'grammar', 'modals do not combine with past forms']] },
  stopword_to_adjective: { relation: R.g, meaning: 'Degree and comparison words sit before an adjective.', pairs: [
    ['as', 'tall', 'ok', 'equal comparison'], ['so', 'tired', 'ok', 'degree intensifier'], ['how', 'clear', 'ok', 'degree question'],
    ['to', 'tall', 'grammar', 'a preposition expects a noun or verb form'], ['of', 'tired', 'grammar', '"of" needs a noun phrase']] },
  stopword_to_adverb: { relation: R.g, meaning: 'Function words anchor time or degree adverbs.', pairs: [
    ['for', 'now', 'ok', 'fixed time phrase'], ['so', 'quickly', 'ok', 'degree intensifier'], ['as', 'well', 'ok', 'additive phrase'],
    ['the', 'quickly', 'grammar', 'a determiner cannot modify an adverb'], ['of', 'sharply', 'grammar', 'no frame lets "of" introduce a manner adverb']] },

  noun_to_stopword: { relation: R.g, meaning: 'Many nouns require a specific preposition to link what follows.', pairs: [
    ['interest', 'in', 'ok', 'topic of interest'], ['reason', 'for', 'ok', 'noun + for'], ['solution', 'to', 'ok', 'solution to a problem'],
    ['solution', 'of', 'collocation', 'English uses "solution to"'], ['interest', 'on', 'collocation', '"interest on" means money owed']] },
  noun_to_noun: { relation: R.c, meaning: 'Two nouns form a compound: the first describes the second.', pairs: [
    ['bus', 'stop', 'ok', 'established compound'], ['coffee', 'shop', 'ok', 'established compound'], ['credit', 'spread', 'ok', 'finance term'], ['paper', 'bag', 'ok', 'material + object'],
    ['stop', 'bus', 'order', 'the describing noun comes first'], ['idea', 'table', 'semantic', 'no recognisable relation between the nouns']] },
  noun_to_verb: { relation: R.c, meaning: 'A noun as subject performs or undergoes an action it is the right kind of thing to do.', pairs: [
    ['price', 'rise', 'ok', 'quantity changes'], ['dog', 'bark', 'ok', 'animal subject'], ['market', 'shifted', 'ok', 'collective subject, change event'], ['water', 'flows', 'ok', 'liquid subject'],
    ['table', 'apologised', 'selectional', '"apologise" requires a human subject'], ['idea', 'barked', 'selectional', '"bark" requires an animal subject']] },
  noun_to_adjective: { relation: R.d, meaning: 'A noun and its adjective relative from the same word family.', pairs: [
    ['gold', 'golden', 'ok', 'noun → -en adjective'], ['danger', 'dangerous', 'ok', 'noun → -ous adjective'], ['wealth', 'wealthy', 'ok', 'noun → -y adjective'],
    ['gold', 'angry', 'semantic', 'no shared word family or meaning'], ['wealth', 'wealthful', 'derivation', 'the established adjective is "wealthy"']] },
  noun_to_adverb: { relation: R.d, meaning: 'A time noun and its adverb relative.', pairs: [
    ['day', 'daily', 'ok', 'time noun → -ly adverb'], ['week', 'weekly', 'ok', 'time noun → -ly adverb'], ['night', 'nightly', 'ok', 'time noun → -ly adverb'],
    ['table', 'tably', 'derivation', 'ordinary nouns do not form adverbs this way'], ['morning', 'morningly', 'derivation', 'English uses "in the morning"']] },

  verb_to_stopword: { relation: R.g, meaning: 'Phrasal and prepositional verbs need a specific particle.', pairs: [
    ['rely', 'on', 'ok', 'prepositional verb'], ['look', 'after', 'ok', 'phrasal verb'], ['give', 'up', 'ok', 'phrasal verb'],
    ['rely', 'at', 'collocation', '"rely" pairs with "on"'], ['depend', 'of', 'collocation', '"depend" takes "on"']] },
  verb_to_noun: { relation: R.c, meaning: 'A verb takes an object or result noun; many pairs are fixed collocations.', pairs: [
    ['make', 'decision', 'ok', 'light-verb collocation'], ['break', 'record', 'ok', 'collocation'], ['drive', 'growth', 'ok', 'cause-effect collocation'], ['water', 'plants', 'ok', 'verb sense of "water"'], ['light', 'candle', 'ok', 'verb sense of "light"'],
    ['do', 'decision', 'collocation', 'decisions are "made", not "done"'], ['drink', 'idea', 'selectional', '"drink" requires a liquid object']] },
  verb_to_verb: { relation: R.g, meaning: 'One verb governs another; the governing verb decides the form that follows.', pairs: [
    ['start', 'working', 'ok', 'takes -ing'], ['help', 'build', 'ok', 'takes bare infinitive'], ['decide', 'leave', 'ok', 'takes to-infinitive (with "to")'],
    ['decide', 'leaving', 'grammar', '"decide" is not followed by -ing'], ['enjoy', 'leave', 'grammar', '"enjoy" requires -ing']] },
  verb_to_adjective: { relation: R.c, meaning: 'Linking verbs connect a subject to a quality; action verbs do not.', pairs: [
    ['stay', 'calm', 'ok', 'linking verb'], ['feel', 'tired', 'ok', 'linking verb'], ['seem', 'fine', 'ok', 'linking verb'],
    ['eat', 'calm', 'grammar', 'action verb, not a linking verb'], ['throw', 'tired', 'grammar', 'action verb, not a linking verb']] },
  verb_to_adverb: { relation: R.c, meaning: 'An adverb tells how, how much or when; the verb must be one that can vary that way.', pairs: [
    ['rise', 'sharply', 'ok', 'rate adverb'], ['speak', 'softly', 'ok', 'manner adverb'], ['run', 'fast', 'ok', 'flat adverb'],
    ['know', 'quickly', 'semantic', '"know" is a state, so speed clashes'], ['die', 'happily', 'context', 'only works as dark humour or in a specific scene']] },

  adjective_to_stopword: { relation: R.g, meaning: 'Adjectives often need a preposition to link a topic.', pairs: [
    ['good', 'at', 'ok', 'skill'], ['afraid', 'of', 'ok', 'fear'], ['interested', 'in', 'ok', 'topic'],
    ['afraid', 'at', 'collocation', '"afraid" takes "of"'], ['interested', 'of', 'collocation', '"interested" takes "in"']] },
  adjective_to_noun: { relation: R.c, meaning: 'The adjective describes the noun; natural pairs satisfy both meaning and collocation habit.', pairs: [
    ['heavy', 'rain', 'ok', 'intensity collocation'], ['strong', 'coffee', 'ok', 'intensity collocation'], ['tight', 'liquidity', 'ok', 'finance collocation'], ['light', 'bag', 'ok', 'weight'], ['fast', 'car', 'ok', 'speed'],
    ['strong', 'rain', 'collocation', 'we say "heavy rain" and "strong wind"'], ['powerful', 'coffee', 'collocation', 'non-idiomatic; "strong coffee"'], ['green', 'idea', 'semantic', 'a colour cannot literally describe an idea']] },
  adjective_to_verb: { relation: R.d, meaning: 'An adjective and the verb meaning "make it that way".', pairs: [
    ['clear', 'clarify', 'ok', 'quality → causative verb'], ['wide', 'widen', 'ok', '-en causative'], ['dark', 'darken', 'ok', '-en causative'],
    ['tall', 'tallen', 'derivation', 'no such verb; "heighten" is used'], ['happy', 'happify', 'derivation', 'exists but rare; "cheer" is natural']] },
  adjective_to_adjective: { relation: R.c, meaning: 'Two adjectives refine a quality or stack in a conventional order.', pairs: [
    ['dark', 'blue', 'ok', 'shade + colour'], ['big', 'old', 'ok', 'size before age'], ['cold', 'wet', 'ok', 'coordinated qualities'],
    ['blue', 'dark', 'order', 'shade word comes before colour'], ['wooden', 'big', 'order', 'size comes before material']] },
  adjective_to_adverb: { relation: R.d, meaning: 'An adjective and its adverb relative; a few are irregular.', pairs: [
    ['quick', 'quickly', 'ok', 'regular -ly'], ['happy', 'happily', 'ok', 'y → ily'], ['good', 'well', 'ok', 'irregular'], ['fast', 'fast', 'ok', 'same form'],
    ['good', 'goodly', 'derivation', 'the adverb of "good" is "well"'], ['friendly', 'friendlily', 'derivation', 'use "in a friendly way"']] },

  adverb_to_stopword: { relation: R.g, meaning: 'Precision/focus adverbs attach to a preposition or conjunction.', pairs: [
    ['just', 'before', 'ok', 'precision'], ['right', 'in', 'ok', 'precision'], ['only', 'if', 'ok', 'focus'],
    ['very', 'before', 'grammar', '"very" modifies adjectives and adverbs'], ['quickly', 'of', 'grammar', 'no pattern for manner adverb + "of"']] },
  adverb_to_noun: { relation: R.g, meaning: 'Focus adverbs can scope over a noun phrase; most adverbs cannot.', pairs: [
    ['even', 'children', 'ok', 'focus adverb'], ['only', 'experts', 'ok', 'focus adverb'], ['almost', 'everyone', 'ok', 'approximator'],
    ['quickly', 'models', 'grammar', 'manner adverbs describe actions'], ['very', 'table', 'grammar', '"very" needs an adjective']] },
  adverb_to_verb: { relation: R.c, meaning: 'An adverb before a verb tells how, how often or how certain the action is.', pairs: [
    ['carefully', 'checked', 'ok', 'manner'], ['quickly', 'ran', 'ok', 'manner'], ['never', 'rose', 'ok', 'frequency'], ['well', 'plays', 'ok', 'manner'],
    ['deliciously', 'checked', 'semantic', '"deliciously" describes taste, not checking'], ['happily', 'died', 'context', 'needs a specific, ironic context']] },
  adverb_to_adjective: { relation: R.c, meaning: 'Degree/manner adverbs intensify an adjective; each has favourite partners.', pairs: [
    ['bitterly', 'cold', 'ok', 'collocation'], ['highly', 'unlikely', 'ok', 'collocation'], ['deeply', 'sad', 'ok', 'collocation'],
    ['highly', 'cold', 'collocation', 'use "bitterly cold"'], ['very', 'pregnant', 'semantic', '"pregnant" is not gradable']] },
  adverb_to_adverb: { relation: R.g, meaning: 'A degree adverb strengthens or softens another adverb.', pairs: [
    ['very', 'quickly', 'ok', 'degree + manner'], ['quite', 'often', 'ok', 'degree + frequency'], ['so', 'slowly', 'ok', 'degree + manner'],
    ['quickly', 'very', 'order', 'the degree adverb goes first'], ['almost', 'maybe', 'semantic', '"maybe" is not gradable']] }
};

// ---------------------------------------------------------------------------
// Class taxonomy (n = 9). The original single "function words" bucket is split
// into determiner, preposition, conjunction and auxiliary, and pronouns are
// modelled separately. LEGACY pairs written against the 5-class bucket are
// re-assigned to the specific class by word and slot (see FW_CLASS / FW_SLOT).
// ---------------------------------------------------------------------------
export const CLASS_IDS = ['determiner', 'pronoun', 'noun', 'verb', 'auxiliary', 'adjective', 'adverb', 'preposition', 'conjunction'];

const FW_CLASS = {
  the: 'determiner', a: 'determiner', an: 'determiner', my: 'determiner', some: 'determiner',
  of: 'preposition', for: 'preposition', in: 'preposition', on: 'preposition', after: 'preposition', at: 'preposition', before: 'preposition', to: 'preposition',
  because: 'conjunction', if: 'conjunction',
  can: 'auxiliary', will: 'auxiliary', must: 'auxiliary',
  as: 'adverb', so: 'adverb', how: 'adverb', up: 'adverb', out: 'adverb'
};
// Slot-specific readings of ambiguous words: "to" before a verb is the infinitive marker,
// "as ... if" is a conjunction pair.
const FW_SLOT = { 'to@verb': 'auxiliary', 'as@if': 'conjunction' };

function resolve(word, other, otherClass) {
  return FW_SLOT[`${word}@${other}`] || FW_SLOT[`${word}@${otherClass}`] || FW_CLASS[word];
}

function reclassify(legacy) {
  const out = {};
  const add = (s, t, pair, meaning) => {
    const k = `${s}_to_${t}`;
    (out[k] ??= []).push(pair);
  };
  for (const [key, ch] of Object.entries(legacy)) {
    const [s, t] = key.split('_to_');
    for (const p of ch.pairs) {
      const [a, b] = p;
      const sc = s === 'stopword' ? resolve(a, b, t) : s;
      const tc = t === 'stopword' ? resolve(b, a, s) : t;
      add(sc, tc, p);
    }
  }
  return out;
}

export const LEGACY_SPLIT = reclassify(LEGACY);

function buildChannels() {
  const out = {};
  for (const s of CLASS_IDS) for (const t of CLASS_IDS) {
    const k = `${s}_to_${t}`;
    const [relation, meaning, licensed = true] = CHANNEL_META[`${s}>${t}`];
    const seen = new Set();
    const pairs = [...(LEGACY_SPLIT[k] || []), ...(EXTRA_PAIRS[`${s}>${t}`] || [])].filter((p) => {
      const id = p[0] + '>' + p[1];
      return seen.has(id) ? false : (seen.add(id), true);
    });
    out[k] = { relation, meaning, licensed, pairs };
  }
  return out;
}

// 9 classes x 9 classes = 81 directed channels.
export const CHANNELS = buildChannels();
