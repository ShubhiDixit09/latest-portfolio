
# Portfolio research and first build

## Reference review

| Reference | What I examined | What informed this build |
| --- | --- | --- |
| [Rauno Freiberg](https://rauno.me/) and [Devouring Details](https://devouringdetails.com/) | The live site makes small interactive demonstrations part of the work. Devouring Details organizes interaction examples under a clear hierarchy. | The featured workbench lets visitors switch between real project interfaces in place. |
| [Adham Dannaway](https://www.adhamdannaway.com/) | The split designer/coder opening gives a compact introduction, with project case studies a click away. | The opening pairs a short introduction with active work. Project names, summaries, and links stay visible and direct. |
| [Brittany Chiang](https://brittanychiang.com/) and [v4 source](https://github.com/bchiang7/v4) | The live site emphasizes compact work descriptions and a full project archive. The older source puts content and presentation in separate directories. | A searchable project index is reachable from the first screen. Project data lives in one editable file. |
| [Lee Robinson](https://leerob.com/) and [source template](https://github.com/leerob/next-mdx-blog) | The live site starts with a concise identity and a scan-friendly notes and writing index. The repository shows its route and content structure. | Technical and research entries get a compact summary with more detailed context after opening. |
| [Bruno Simon](https://www.bruno-simon.com/) and [2019 source](https://github.com/brunosimon/folio-2019) | The current live site did not load in the browser session. The accompanying public write-up and 2019 source show a bespoke 3D world with separate assets and application source. | One distinctive interactive area can establish the site’s identity. A direct index serves visitors who want to skip the feature. |

I also reviewed Shubhi’s [original portfolio](https://github.com/ShubhiDixit09/Portfolio) and [latest version](https://github.com/ShubhiDixit09/Portfolio_Latest). The previous data file already had project case studies, screenshots, and 12 certificates. This build reuses public assets and recasts the site as a project catalog with dedicated Work, Achievements, About, and Contact views. It incorporates the later GitHub project record and the supplied résumé. Project case studies identify scope and evidence, especially for simulation metrics, small evaluation sets, shared projects, and proposed upstream changes.

## Files

Open `portfolio/index.html` in a browser. Keep the folder intact because it contains the CSS, JavaScript, WebP images, and résumé. The site has no build step or server-side dependency. `data.js` contains project entries, evidence, actions, milestones, and credentials. Project links open original apps, demos, repositories, or competition records where the underlying source is available. The local prototype includes public-facing content and source links. It has not been published.
