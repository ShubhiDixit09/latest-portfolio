// Content and order are fixed: everything comes straight from the current site's data files.
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url), site = new URL('../', root);
const ctx = {};
vm.createContext(ctx);
for (const name of ['data.js', 'contributions.js', 'case-notes.js'])
  vm.runInContext(fs.readFileSync(new URL(name, site), 'utf8'), ctx);
const data = vm.runInContext('({projects, kaggle: kaggleCompetitions, open: openSourceContributions, notes: caseNotes, milestones, credentials})', ctx);

const entry = group => p => ({
  group, id: p.id, name: p.name, category: p.category, kind: p.kind, title: p.title, summary: p.summary, tag: p.tag,
  build: p.build, evidence: p.evidence, stack: p.stack, links: p.links, image: p.image, notes: data.notes[p.id],
});
const work = [
  ...data.projects.map(entry('Projects')),
  ...data.kaggle.map(entry('Kaggle Competitions')),
  ...data.open.map(p => ({ group: 'Open Source Contributions', id: p.id, name: p.name, category: p.group, title: p.repository, summary: p.summary, kind: p.status, links: p.links, highlights: p.highlights, related: p.related })),
];
fs.mkdirSync(new URL('public/assets/', root), { recursive: true });
fs.writeFileSync(new URL('public/work.json', root), JSON.stringify(work));
fs.writeFileSync(new URL('public/record.json', root), JSON.stringify({ milestones: data.milestones, credentials: data.credentials }));
const certificates = data.credentials.flatMap(c => [`${c[3]}.webp`, `${c[3]}-thumb.webp`, ...(c[6] ? [`${c[6]}.webp`] : [])]);
for (const file of [...work.filter(w => w.image).map(w => `${w.image}.webp`), ...certificates, 'shubhi-dixit-resume.pdf', 'github-activity.svg'])
  fs.copyFileSync(new URL(`assets/${file}`, site), new URL(`public/assets/${file}`, root));
console.log(`${work.length} entries`);
