# Rebuild previews

Stage 1: three directions for the new portfolio. The live site at the repository root is unchanged.

```powershell
npm install --prefix next
```

```powershell
npm run dev --prefix next -- --port 5173
```

Open `/night.html`, `/plate.html` or `/line.html`. Screenshots are in `docs/stage1/`.

- `scripts/build-data.mjs` builds `public/work.json` from the site's data files (same content, same order). Given the path to `chiraag_data.sql` from the `chiraag-ig` repository, it also rebuilds `public/chiraag.json`.
- Map data © OpenStreetMap contributors. Lamp positions come from the CHIRAAG pilot snapshot of 4 September 2026.
