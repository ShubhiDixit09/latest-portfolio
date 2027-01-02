import { tour } from './tour';
import { facts, s } from './facts';
// The points become the pilot's mapped streetlights, and routing runs on the archived street graph.
import { adjacency, candidates, within, type Graph, type Route } from '../route';
import { $, N, clamp, ease, put, still, type Rgb, type World } from '../util';

type Data = Graph & { lamps: number[]; journey: [number, number] };
const LAMP: Rgb = [214, 128, 0];

export const chiraag = () => tour('chiraag', [123, 30, 58], [
  { label: 'Try it', caption: 'The archived pilot map. Slide the detour, or tap a junction.', demo: true },
  s('Safer route', 'chiraag-route', 'The live pilot: less unlit road for a few more metres.'),
  s('Your controls', 'chiraag-controls', 'Time of night, longest detour and how to treat unsurveyed streets.'),
  facts('Evidence', 'Dark and unknown are kept apart.', [
    ['Unlit metres', 'Measures the road left uncovered, not a lamp count.'],
    ['Unsurveyed', 'Shown as unknown, never quietly called safe.'],
    ['Each street', 'Click it to see the dark share, the longest gap and whether it was observed.'],
    ['Night audits', 'A person’s observation overrides the estimate.'],
  ]),
  facts('Pilot results', '50 journeys of 500 m to 2.5 km, routed at 11 pm.', [
    ['36 of 50', 'Had a route with less exposure.'],
    ['136 m', 'Median unlit road avoided.'],
    ['28 m', 'Median extra walking.'],
    ['3,970', 'Road segments, with 7,120 mapped lamps.'],
  ]),
], nightMap());

function nightMap(): World {
  let map: Data | null = null, adj: ReturnType<typeof adjacency>, order: number[] = [];
  const lampT = new Float32Array(N * 2);
  let view = { s: 1, x: 0, y: 0 }, origin = 0, dest = 0, routes: Route[] = [], chosen: Route, drawStart = 0;
  const slider = $<HTMLInputElement>('#detour');
  const project = (x: number, y: number): [number, number] => [x * view.s + view.x, y * view.s + view.y];

  function fit() {
    if (!map || !routes.length) return;
    const box = $('#chiraag .tour-view').getBoundingClientRect();
    const pts = routes.flatMap(r => r.nodes).map(n => map!.nodes[n]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const s = Math.min(box.width / (x1 - x0 + 160), box.height / (y1 - y0 + 160));
    view = { s, x: box.left + box.width / 2 - s * (x0 + x1) / 2, y: box.top + box.height / 2 - s * (y0 + y1) / 2 };
    for (let i = 0; i < N; i++) {
      const j = order[i];
      [lampT[2 * i], lampT[2 * i + 1]] = project(map.lamps[2 * j], map.lamps[2 * j + 1]);
    }
    world.dirty = true;
  }

  function pick() {
    const base = routes[0], r = within(routes, +slider.value / 100);
    if (!chosen || r.edges.join() !== chosen.edges.join()) drawStart = performance.now();
    chosen = r; world.dirty = true;
    $('#detour-value').textContent = `${slider.value}%`;
    $('#r-length').textContent = `${Math.round(r.length)} m`;
    $('#r-extra').textContent = `+${Math.round(r.length - base.length)} m`;
    $('#r-unlit').textContent = `${Math.round(r.unlit)} m`;
    $('#r-avoided').textContent = `${Math.round(base.unlit - r.unlit)} m`;
    $('#r-unknown').textContent = `${Math.round(r.unknown)} m`;
  }

  function reroute(refit: boolean) {
    const next = candidates(map!, adj, origin, dest);
    if (!next.length) return;
    routes = next; pick();
    if (refit) fit();
  }

  fetch('./chiraag.json').then(r => r.json()).then((data: Data) => {
    map = data; adj = adjacency(data); [origin, dest] = data.journey;
    order = Array.from({ length: N }, (_, i) => i).sort((a, b) => data.lamps[2 * a] - data.lamps[2 * b]);
    reroute(true);
  });

  slider.addEventListener('input', () => map && pick());
  $('#shuffle').addEventListener('click', () => {
    if (!map) return;
    for (let tries = 0; tries < 60; tries++) {
      const n = Math.floor(Math.random() * map.nodes.length);
      const length = candidates(map, adj, origin, n)[0]?.length ?? 0;
      if (length > 900 && length < 2200) { dest = n; reroute(true); return; }
    }
  });
  $('#reset').addEventListener('click', () => { if (map) { dest = map.journey[1]; reroute(true); } });
  // Tapping the map moves B. A click never fires while scrolling, so the page stays scrollable.
  $('#map').addEventListener('click', ev => {
    if (!map || document.body.dataset.screen !== 'chiraag' || $('#chiraag').dataset.mode !== 'demo') return;
    const { clientX, clientY } = ev as MouseEvent;
    let best = -1, d = 40;
    map.nodes.forEach((p, n) => {
      const [x, y] = project(...p), dd = Math.hypot(x - clientX, y - clientY);
      if (dd < d && adj[n].length) { best = n; d = dd; }
    });
    if (best >= 0 && best !== origin) { dest = best; reroute(false); }
  });

  const world: World = {
    dirty: true,
    layout: fit,
    enter() { fit(); drawStart = performance.now() + 900; world.dirty = true; },
    frame(_now, _dt, out) {
      const size = innerWidth < 700 ? 2.6 : 3.4;
      for (let i = 0; i < N; i++) put(out, i, lampT[2 * i], lampT[2 * i + 1], LAMP, 0.7, size);
    },
    draw(ctx, now) {
      if (!map || !routes.length) return;
      const line = (i: number) => {
        const [a, b, , , mid] = map!.edges[i];
        ctx.moveTo(...project(...map!.nodes[a]));
        for (let k = 0; k < mid.length; k += 2) ctx.lineTo(...project(mid[k], mid[k + 1]));
        ctx.lineTo(...project(...map!.nodes[b]));
      };
      const routePath = (r: Route, upto: number) => {
        const pts: [number, number][] = [];
        r.edges.forEach((e, k) => {
          const [a, , , , mid] = map!.edges[e];
          const m: [number, number][] = [];
          for (let j = 0; j < mid.length; j += 2) m.push([mid[j], mid[j + 1]]);
          if (a !== r.nodes[k]) m.reverse();
          pts.push(map!.nodes[r.nodes[k]], ...m);
        });
        pts.push(map!.nodes[r.nodes.at(-1)!]);
        const screen = pts.map(p => project(...p));
        let total = 0;
        for (let i = 1; i < screen.length; i++) total += Math.hypot(screen[i][0] - screen[i - 1][0], screen[i][1] - screen[i - 1][1]);
        ctx.setLineDash(upto < 1 ? [total * upto, total] : []);
        ctx.beginPath();
        screen.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
        ctx.stroke();
        ctx.setLineDash([]);
      };
      const groups: [string, number, number[], (d: number) => boolean][] = [
        ['#a4a9d2', 1, [], d => d >= 0 && d < 0.5],
        ['#b9bdde', 1, [2, 5], d => d < 0],
        ['#3a3d63', 3.5, [], d => d >= 0.5],
      ];
      for (const [style, width, dash, test] of groups) {
        ctx.strokeStyle = style; ctx.lineWidth = width; ctx.setLineDash(dash);
        ctx.beginPath();
        map.edges.forEach((e, i) => test(e[3]) && line(i));
        ctx.stroke();
      }
      ctx.setLineDash([]);
      const upto = still ? 1 : ease(clamp((now - drawStart) / 700));
      ctx.strokeStyle = '#5a5e9a'; ctx.lineWidth = 3; routePath(routes[0], 1);
      ctx.save();
      ctx.shadowColor = ctx.strokeStyle = '#f3a21b'; ctx.shadowBlur = 18; ctx.lineWidth = 6;
      if (upto > 0) routePath(chosen, upto);
      ctx.restore();
      for (const [n, label] of [[origin, 'A'], [dest, 'B']] as const) {
        const [x, y] = project(...map.nodes[n]);
        ctx.fillStyle = '#e6395f'; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label, x, y + 0.5);
      }
      world.dirty = now - drawStart < 760;
    },
  };
  return world;
}
