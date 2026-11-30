# All Spark

A client-side workbench for inspecting **m words**, **n classes** and the **directed knowledge connections** between them. Static site: no build step, works on GitHub Pages.

## Run

```bash
npm start        # serves http://localhost:8080 (PORT=... to change)
npm test         # data-integrity and counting tests
```

On GitHub Pages: Settings → Pages → Deploy from branch `main`, `/` (root).

## Data model (`src/data.js`)

- **n = 9 classes:** determiner, pronoun, noun, verb, auxiliary/modal, adjective, adverb, preposition, conjunction (the former catch-all "function words" bucket is split, since it is a group of classes). Multi-role words (◆) hold several classes.
- **81 channels (n×n = n²)**, one per directed `source class → target class` (including same-class).
- Each channel: `{ relation, meaning, pairs }`. A pair is `[a, b, 'ok', note]` (compatible) or `[a, b, <mismatchType>, reason]` (strained). Mismatch types: grammar, selectional, collocation, semantic, context, derivation, order.
- **m words are derived** (`buildDataset` in `src/model.js`): a word belongs to the class of the slot it appears in, so one surface form can hold several classes (multi-role, e.g. *light*, *fast*, *so*, *water*). `SENSE_NOTES` adds per-class sense notes for some words.

## What the UI shows

- KPIs: m, n, memberships, documented connections, raw N(N−1).
- Raw capacity calculator: N = Σnᵢ, class out-links nᵢ(N−1), channel A→B = nₐ×n_b (nₐ(nₐ−1) within a class). Presets: the curated sample, plus 25k/60k/500k/2M reference pools (raw capacity only; closed-class totals are split among the five closed classes by assumed shares).
- 9×9 matrix toggling raw capacity and documented compatible/strained counts; channel inspector with compatible and strained pairs and reasons.
- Word explorer and class members: roles, senses, incoming and outgoing connections per word.
- Coverage table (possible vs documented pairs per channel) and a animated connection flow graph (drag nodes, click to pick source and target, class layers).

## Assumptions

- The sample is **hand-curated and small, not exhaustive**; documented counts are lower bounds, not measured rates. No scores or percentages are invented.
- Words are surface forms, not lemmas; judgments are curated English usage notes.
- Raw capacity counts what could be paired; it does not imply usability.

## Graph and custom data
- Flow graph: layers (closed-class connectors / noun+verb / modifiers), source and target filters, compatible/strained filter, rank badges by pool size, raw out-links or documented pairs, "Arrange layers by rank", and hover/click on nodes and edges for pairs and reasons.
- Export/import documented pairs as JSON or CSV (`source_class,target_class,word_a,word_b,status,note`); imports are validated against the 9 classes and the strain reasons.

## Layout
Five tabs: Overview (pool ladder, class capacity), Channel Matrix, Flow Graph (ranking, layers, filters, detail panel), Word Explorer (search, members, documented vs possible per channel) and Data (assumptions, reason definitions, import/export). A selection bar and jump buttons carry the selected channel or word across tabs; the active tab is kept in the URL hash.

## Import status values
`ok` = compatible ✓. Strained ✗ reasons: `grammar`, `selectional`, `collocation`, `semantic`, `context`, `derivation`, `order`. The header badge shows Curated sample or Custom import; the Data tab shows a summary (loaded, skipped, classes affected) after each import. `to` is a particle in traditional grammar and is grouped with auxiliaries here because no particle class is modelled.

## Branding
The logo is an inline SVG recreation of the supplied wordmark (orange spark in place of the A), using the theme text colour so it works in light and dark mode; the spark is also the favicon. Each tab opens with a short hero statement.
