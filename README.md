# The All Spark — Combinatorial Connection Workbench

Client-side demo: word-class pool sizing, exact directed-link combinatorics (`n_i(N − 1)`), a 5×5 channel matrix, a draggable canvas flow graph, and a multi-trillion-parameter scaling estimator.

```bash
npm start      # http://localhost:8080 (PORT=... to change)
npm test       # unit tests for the calculation model
```

No dependencies to install (Node 18+). Tailwind and fonts load from CDNs, so the browser needs internet access.

## Layout

- `src/model.js` — word classes, 25 channel specs, presets, and pure calculations (tested)
- `src/main.js` — UI rendering, canvas graph, event wiring
- `index.html`, `src/styles.css` — shell and styles
- `server.js` — tiny static server

## Parameter model

`params = 2.4T × 3.4^(order−3) × (dim/128) × (N/60k)^0.58 × (0.65 + 0.35·density/0.0042%)`

The 60k preset at order 3 / 128d / 0.0042% density yields 2.40T. This is a heuristic illustration, not a measured model size.
