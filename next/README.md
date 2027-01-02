# Portfolio rebuild (Stage 3)

"Night survey": one field of 7,120 points, moved between projects along a metro line.

```sh
npm install
npm run dev     # copies content from ../data.js first, then serves
npm run build   # type-checks and writes dist/
```

Stations: opening, TAAL, DHARTI, Ghar Tak, MuskMelon, CHIRAAG, GROVE-VCR, ChronoSync, PramaanBot.
Pages: achievements, more projects, certificates, Kaggle, open source, about, contact. Every project, Kaggle entry and certificate has
its own address. Without JavaScript the build still contains the full list.

Content comes from `../data.js`, `../case-notes.js` and `../contributions.js`, in the same order.
About and contact text is in `index.html`.

What each station runs:

- TAAL: arrival, queue and Decision-Phase Index formulas from `backend/simulation.py`, simplified, synthetic crowd.
- DHARTI: screens of the prototype (`public/shots`), and the continuity sweep from `web/js/pci_engine.js` over a made-up corridor.
- Ghar Tak and MuskMelon: screens of the live apps. The Ghar Tak opening graphic is a drawing, not a map.
- PramaanBot: the app’s retrieval code and corpus (`src/vendor/pramaan`), and its screens.
- CHIRAAG: Dijkstra on the archived 4 September 2026 pilot graph. Map data © OpenStreetMap contributors.
  `node scripts/build-data.mjs <path to chiraag_data.sql>` regenerates it.
- GROVE-VCR: the recorded per-question results (`src/data/grove.csv`).
- ChronoSync: the project's own solver (`src/vendor/chronosync`, MIT) in a Web Worker.

## Publishing (not switched on)

GitHub Pages still publishes the root of `main`. To publish this build: merge `rebuild` into `main`, set
Settings → Pages → Source to "GitHub Actions", then run "Deploy the rebuilt site". The hourly activity
workflow is unchanged, and the site reads its calendar straight from `main`.

## Stage 4: critique pass

- Email is back in the header, and the opening screen names the first three stations.
- The line ends in "More", which lists the ten projects that have no station.
- Popups for the seven station projects offer "Operate it here".
- A phone held sideways gets the panel on the left and the drawing on the right.
- Each view has its own tab title and one `h1`; a station reached from a button takes focus.
- Reduced motion also stills the DHARTI and GROVE-VCR pulses and shows JeevanMesh's outcome at once.
- Devices with four cores or fewer and 4 GB or less draw every second point.

To try the production build: `npm run build`, then `npm run preview`.

## Stage 5

- The train on the metro line can be held and slid; letting go stops at the nearest station.
- Light colour theme. Station colours are darkened for contrast.
- The opening panel is "What I’m working on" alone, at a larger size.

## Stage 6

- The line is TAAL, DHARTI, Ghar Tak, MuskMelon, CHIRAAG, GROVE-VCR, ChronoSync, PramaanBot. JeevanMesh is under More.
- Scrolling or swiping moves along the line; anything that can still scroll does that first.
- Achievements is its own page. All work and More are boxes, with a filter and section tiles.
- GROVE-VCR shows all three gains, from the first prototype to the final system.
