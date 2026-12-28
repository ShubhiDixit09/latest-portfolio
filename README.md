
# Shubhi Dixit — Latest Portfolio

Static portfolio for Shubhi Dixit, a Computer Science and Engineering student at Delhi Technological University. The site includes a featured workbench, 20 project entries, a three-entry Kaggle competition section, a separate Open Source Contributions section, and an academic record.

## Open the site

Open `index.html` in a browser. Keep the folder structure intact. No build step, package installation, or environment file is required. To preview over HTTP from this directory, run:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Then open [the loopback preview](http://127.0.0.1:8765/).

## Files to reuse

| Path | Contents |
| --- | --- |
| [data.js](data.js) | Source data for projects, links, academic milestones, and credentials |
| [contributions.js](contributions.js) | GitHub contribution summaries, verified status labels, and original PR and issue links |
| [case-notes.js](case-notes.js) | Project-specific walkthroughs, evaluation context, and metrics |
| [records/portfolio.json](records/portfolio.json) | Portable content snapshot for another website or editor |
| [records/project-history.md](records/project-history.md) | Dated GitHub inventory, career context, and project evidence |
| [records/certificates](records/certificates) | All 16 original files from the updated Drive folder |
| [records/certificate-sources.json](records/certificate-sources.json) | Original filenames, Drive source links, gallery previews, and checksums |
| [records/project-images](records/project-images) | Original project screenshots used in the current site |
| [assets](assets) | Website-ready previews, certificate thumbnails, and the résumé PDF |
| [docs/design-research.md](docs/design-research.md) | Reference research for the original portfolio build |

Fifteen gallery entries represent 16 source files because the McKinsey Forward badge and certificate share one entry. This repository is private and contains the original credentials, résumé, and project history. A public deployment should use a separately reviewed set of web assets.

## Update and verify

Edit `data.js`, `case-notes.js`, and `contributions.js`, then regenerate the portable snapshot and check the result:

```powershell
node scripts/records.cjs --write
node scripts/records.cjs
```

The verifier checks the snapshot, project IDs, certificate checksums, and referenced local assets. For a new credential, add its original to `records/certificates/`, add its provenance and SHA-256 to the manifest, and then add the full-size preview and thumbnail to `assets/`. Commit the record and its asset changes together.
