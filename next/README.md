# Portfolio rebuild (Stage 2)

Direction A, "Night survey", with a Delhi metro line as the way between projects.

```sh
npm install
npm run dev     # copies content from ../data.js first, then serves
npm run build   # type-checks and writes dist/
```

Built: the opening, the TAAL and CHIRAAG stations, the move between them, a popup with its own
address for every project and Kaggle entry, and the "All work" list. Still to do: the other
stations, certificates, achievements, skills, about, contact, and a page that works without JavaScript.

Content comes from `../data.js`, `../case-notes.js` and `../contributions.js`, in the same order.
`node scripts/build-data.mjs <path to chiraag_data.sql>` regenerates the CHIRAAG street data.

- TAAL: arrival, queue and Decision-Phase Index formulas follow `backend/simulation.py` in the taal repository,
  simplified, with its synthetic "event conclusion" scenario.
- CHIRAAG: archived pilot data of 4 September 2026. Map data © OpenStreetMap contributors.

GitHub Pages still publishes the root of `main`; nothing here changes the live site.
