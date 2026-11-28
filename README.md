# All Spark

A client-side workbench for inspecting **m words**, **n classes** and the **directed knowledge connections** between them. Static site: no build step, works on GitHub Pages.

## Run

```bash
npm start        # serves http://localhost:8080 (PORT=... to change)
npm test         # data-integrity and counting tests
```

On GitHub Pages: Settings → Pages → Deploy from branch `main`, `/` (root).

## Data model (`src/data.js`)

- **n = 5 classes:** function words, nouns, verbs, adjectives, adverbs.
- **25 channels**, one per directed `source class → target class` (including same-class).
- Each channel: `{ relation, meaning, pairs }`. A pair is `[a, b, 'ok', note]` (compatible) or `[a, b, <mismatchType>, reason]` (strained). Mismatch types: grammar, selectional, collocation, semantic, context, derivation, order.
- **m words are derived** (`buildDataset` in `src/model.js`): a word belongs to the class of the slot it appears in, so one surface form can hold several classes (multi-role, e.g. *light*, *fast*, *so*, *water*). `SENSE_NOTES` adds per-class sense notes for some words.

## What the UI shows

- KPIs: m, n, memberships, documented connections, raw N(N−1).
- Raw capacity calculator: N = Σnᵢ, class out-links nᵢ(N−1), channel A→B = nₐ×n_b (nₐ(nₐ−1) within a class). Presets: the sample dataset, plus 25k/60k/500k reference pools (raw capacity only).
- 5×5 matrix toggling raw capacity and documented compatible/strained counts; channel inspector with compatible and strained pairs and reasons.
- Word explorer and class members: roles, senses, incoming and outgoing connections per word.
- Coverage table (possible vs documented pairs per channel) and a animated connection flow graph (drag nodes, click to pick source and target, class layers).

## Assumptions

- The sample is **hand-curated and small, not exhaustive**; documented counts are lower bounds, not measured rates. No scores or percentages are invented.
- Words are surface forms, not lemmas; judgments are curated English usage notes.
- Raw capacity counts what could be paired; it does not imply usability.
