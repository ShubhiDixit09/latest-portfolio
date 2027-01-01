// Builds public/chiraag.json from CHIRAAG's archived pilot dump, and public/work.json from data.js.
// Usage: node scripts/build-data.mjs <path to chiraag_data.sql>
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('..', import.meta.url);

const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../data.js', root), 'utf8') +
  ';this.out={projects,kaggle:kaggleCompetitions}', ctx);
vm.runInContext(fs.readFileSync(new URL('../contributions.js', root), 'utf8') +
  ';this.open=openSourceContributions', ctx);
// Content and order are fixed: they come straight from the current site's data files.
const slim = group => p => ({ group, id: p.id, name: p.name, summary: p.summary, links: p.links });
fs.writeFileSync(new URL('public/work.json', root),
  JSON.stringify([
    ...ctx.out.projects.map(slim('Projects')),
    ...ctx.out.kaggle.map(slim('Kaggle Competitions')),
    ...ctx.open.map(slim('Open Source Contributions')),
  ]));

const sqlPath = process.argv[2];
if (!sqlPath) { console.log('work.json written; no SQL path, chiraag.json unchanged'); process.exit(0); }

function table(lines, name) {
  const start = lines.findIndex(l => l.startsWith(`COPY public.${name} (`));
  const rows = [];
  for (let i = start + 1; lines[i] !== '\\.'; i++) if (lines[i]) rows.push(lines[i].split('\t'));
  return rows;
}
// EWKB with SRID, little endian
function points(hex) {
  const b = Buffer.from(hex, 'hex');
  const type = b.readUInt32LE(1);
  let o = type & 0x20000000 ? 9 : 5;
  if ((type & 0xff) === 1) return [[b.readDoubleLE(o), b.readDoubleLE(o + 8)]];
  const n = b.readUInt32LE(o); o += 4;
  return Array.from({ length: n }, (_, i) => [b.readDoubleLE(o + 16 * i), b.readDoubleLE(o + 16 * i + 8)]);
}

const lines = fs.readFileSync(sqlPath, 'utf8').split(/\r?\n/);
const roads = table(lines, 'road_segments').map(f => ({
  length: +f[2], dark: f[3] === '\\N' ? null : +f[3], pts: points(f[7])
}));
const lamps = table(lines, 'streetlights').map(f => points(f[2])[0]);

const all = roads.flatMap(r => r.pts);
const lon0 = Math.min(...all.map(p => p[0])), lat1 = Math.max(...all.map(p => p[1]));
const kx = 111320 * Math.cos(28.62 * Math.PI / 180), ky = 110574;
const m = p => [Math.round((p[0] - lon0) * kx), Math.round((lat1 - p[1]) * ky)];

const nodeIds = new Map(), nodes = [];
const node = p => {
  const key = p.join(',');
  if (!nodeIds.has(key)) { nodeIds.set(key, nodes.length); nodes.push(m(p)); }
  return nodeIds.get(key);
};
const edges = roads.map(r => [
  node(r.pts[0]), node(r.pts.at(-1)), Math.round(r.length * 10) / 10,
  r.dark === null ? -1 : Math.round(r.dark * 1000) / 1000,
  r.pts.slice(1, -1).map(m).flat()
]);
fs.writeFileSync(new URL('public/chiraag.json', root),
  JSON.stringify({ nodes, edges, lamps: lamps.map(m).flat() }));
console.log({ segments: edges.length, nodes: nodes.length, lamps: lamps.length });

const { adjacency, candidates, within } = await import('../src/route.ts');
const file = new URL('public/chiraag.json', root);
const g = JSON.parse(fs.readFileSync(file, 'utf8'));
const adj = adjacency(g);
let seed = 7, best = null;
const rand = n => (seed = (seed * 48271) % 2147483647) % n;
for (let i = 0; i < 2500; i++) {
  const a = rand(g.nodes.length), b = rand(g.nodes.length);
  const [ax, ay] = g.nodes[a], [bx, by] = g.nodes[b];
  const d = Math.hypot(ax - bx, ay - by);
  if (d < 650 || d > 1300) continue;
  const r = candidates(g, adj, a, b);
  if (!r.length || r[0].length > 1700 || r[0].unknown > r[0].length * 0.2) continue;
  const steps = [0, 0.03, 0.06, 0.1, 0.15, 0.2].map(c => within(r, c));
  const distinct = new Set(steps.map(s => s.edges.join())).size;
  const last = steps.at(-1);
  if (last.unknown > last.length * 0.25) continue;
  const score = (r[0].unlit - last.unlit) * Math.min(distinct, 4);
  if (!best || score > best.score) best = { score, a, b, distinct, steps: steps.map(s => [Math.round(s.length), Math.round(s.unlit)]) };
}
g.journey = [best.a, best.b];
fs.writeFileSync(file, JSON.stringify(g));
console.log(best);
