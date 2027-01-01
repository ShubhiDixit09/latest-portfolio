import { Field, textTargets } from './field';
import { adjacency, candidates, within, type Graph, type Route } from './route';

export type Rgb = [number, number, number];
export type Theme = {
  additive: boolean;
  name: Rgb[];            // colours of the points while they spell the name
  lamp: Rgb;              // colour of the points once they are streetlights
  nameSize: number; lampSize: number; lampAlpha: number;
  road: string; dark: string; unknown: string;
  base: string; chosen: string; glow: number; pin: string;
  plot?: string;          // draw r(t) on canvas#plot in this colour
};
type Map_ = Graph & { lamps: number[]; journey: [number, number] };
type Work = { group: string; id: string; name: string; summary: string; links: [string, string][] };

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (v: number) => Math.max(0, Math.min(1, v));

export async function start(theme: Theme) {
  setupWork();
  const fieldCanvas = $<HTMLCanvasElement>('#field'), mapCanvas = $<HTMLCanvasElement>('#map');
  const N = 7120;
  let field: Field;
  try { field = new Field(fieldCanvas, N, theme.additive); }
  catch { document.body.classList.add('no-field'); return; }

  await document.fonts.ready;
  const map: Map_ = await (await fetch('./chiraag.json')).json();
  const adj = adjacency(map);
  const ctx = mapCanvas.getContext('2d')!;

  // Kuramoto oscillators: one per point.
  const theta = new Float32Array(N), omega = new Float32Array(N), spread = new Float32Array(N),
    angle = new Float32Array(N), delay = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    theta[i] = still ? 0 : (Math.random() - 0.5) * 1.1;
    const g = Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random());
    omega[i] = still ? 0 : g * 0.22;
    spread[i] = 8 + Math.random() ** 2 * 90;
    angle[i] = Math.random() * Math.PI * 2;
    delay[i] = Math.random() * 0.12;
  }
  // Lamps ordered left to right, like the name targets, so the journey reads as one sweep.
  const lampOrder = Array.from({ length: N }, (_, i) => i).sort((a, b) => map.lamps[2 * a] - map.lamps[2 * b]);

  let W = 0, H = 0, nameT: Float32Array = new Float32Array(N * 2);
  const lampT = new Float32Array(N * 2);
  let view = { s: 1, x: 0, y: 0 };
  let dest = map.journey[1];
  const origin = map.journey[0];
  let routes: Route[] = [], chosen: Route, drawStart = 0, mapDirty = true;
  const slider = $<HTMLInputElement>('#detour');

  const project = (x: number, y: number): [number, number] => [x * view.s + view.x, y * view.s + view.y];

  function fit() {
    const box = $('#mapbox').getBoundingClientRect();
    const pts = routes.flatMap(r => r.nodes).map(n => map.nodes[n]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const s = Math.min(box.width / (x1 - x0 + 160), box.height / (y1 - y0 + 160));
    view = { s, x: box.left + box.width / 2 - s * (x0 + x1) / 2, y: box.top + box.height / 2 - s * (y0 + y1) / 2 };
    for (let i = 0; i < N; i++) {
      const j = lampOrder[i];
      [lampT[2 * i], lampT[2 * i + 1]] = project(map.lamps[2 * j], map.lamps[2 * j + 1]);
    }
    mapDirty = true;
  }

  function reroute(refit: boolean) {
    const next = candidates(map, adj, origin, dest);
    if (!next.length) return;
    routes = next;
    pick();
    if (refit) fit();
  }

  function pick() {
    const detour = +slider.value / 100;
    const r = within(routes, detour), base = routes[0];
    if (!chosen || r.edges.join() !== chosen.edges.join()) drawStart = performance.now();
    chosen = r; mapDirty = true;
    $('#detour-value').textContent = `${slider.value}%`;
    $('#r-length').textContent = `${Math.round(r.length)} m`;
    $('#r-extra').textContent = `+${Math.round(r.length - base.length)} m`;
    $('#r-unlit').textContent = `${Math.round(r.unlit)} m`;
    $('#r-avoided').textContent = `${Math.round(base.unlit - r.unlit)} m`;
    $('#r-unknown').textContent = `${Math.round(r.unknown)} m`;
  }

  function line(i: number) {
    const [a, b, , , mid] = map.edges[i];
    ctx.moveTo(...project(...map.nodes[a]));
    for (let k = 0; k < mid.length; k += 2) ctx.lineTo(...project(mid[k], mid[k + 1]));
    ctx.lineTo(...project(...map.nodes[b]));
  }

  function routePath(r: Route, upto: number) {
    const pts: [number, number][] = [];
    r.edges.forEach((e, k) => {
      const [a, , , , mid] = map.edges[e];
      const m: [number, number][] = [];
      for (let j = 0; j < mid.length; j += 2) m.push([mid[j], mid[j + 1]]);
      if (a !== r.nodes[k]) m.reverse();
      pts.push(map.nodes[r.nodes[k]], ...m);
    });
    pts.push(map.nodes[r.nodes.at(-1)!]);
    const screen = pts.map(p => project(...p));
    let total = 0;
    for (let i = 1; i < screen.length; i++) total += Math.hypot(screen[i][0] - screen[i - 1][0], screen[i][1] - screen[i - 1][1]);
    ctx.setLineDash(upto < 1 ? [total * upto, total] : []);
    ctx.beginPath();
    screen.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawMap(now: number) {
    const dpr = Math.min(devicePixelRatio, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = ctx.lineJoin = 'round';
    const groups: [string, number, number[], (d: number) => boolean][] = [
      [theme.road, 1, [], d => d >= 0 && d < 0.5],
      [theme.unknown, 1, [2, 5], d => d < 0],
      [theme.dark, 3.5, [], d => d >= 0.5],
    ];
    for (const [style, width, dash, test] of groups) {
      ctx.strokeStyle = style; ctx.lineWidth = width; ctx.setLineDash(dash);
      ctx.beginPath();
      map.edges.forEach((e, i) => test(e[3]) && line(i));
      ctx.stroke();
    }
    ctx.setLineDash([]);
    const upto = still ? 1 : ease(clamp((now - drawStart) / 700));
    ctx.strokeStyle = theme.base; ctx.lineWidth = 3; routePath(routes[0], 1);
    ctx.save();
    ctx.shadowColor = theme.chosen; ctx.shadowBlur = theme.glow;
    ctx.strokeStyle = theme.chosen; ctx.lineWidth = 6; routePath(chosen, upto);
    ctx.restore();
    for (const [n, label] of [[origin, 'A'], [dest, 'B']] as const) {
      const [x, y] = project(...map.nodes[n]);
      ctx.fillStyle = theme.pin; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y + 0.5);
    }
    mapDirty = now - drawStart < 760;
  }

  // Screens
  let onMap = location.hash === '#chiraag';
  let t = onMap ? 1 : 0;
  function show() {
    onMap = location.hash === '#chiraag';
    document.body.dataset.screen = onMap ? 'chiraag' : 'home';
    $('#home').inert = onMap; $('#chiraag').inert = !onMap;
    if (onMap) drawStart = performance.now() + 500;
    mapDirty = true;
  }
  addEventListener('hashchange', show);

  function layout() {
    const w = innerWidth, h = innerHeight;
    // A phone's address bar changes the height only; keep the picture still then.
    if (w === W && Math.abs(h - H) < 120) return;
    W = w; H = h;
    mapCanvas.width = W * Math.min(devicePixelRatio, 2); mapCanvas.height = H * Math.min(devicePixelRatio, 2);
    field.resize(W, H);
    nameT = textTargets([...document.querySelectorAll<HTMLElement>('#name span')], N);
    fit();
  }
  addEventListener('resize', layout);

  reroute(false);
  show();
  layout();
  document.body.classList.add('field-on');

  slider.addEventListener('input', pick);
  $('#shuffle').addEventListener('click', () => {
    for (let tries = 0; tries < 60; tries++) {
      const n = Math.floor(Math.random() * map.nodes.length);
      const r = dijkstra_len(n);
      if (r > 900 && r < 2200) { dest = n; reroute(true); return; }
    }
  });
  const dijkstra_len = (n: number) => candidates(map, adj, origin, n)[0]?.length ?? 0;
  $('#reset').addEventListener('click', () => { dest = map.journey[1]; reroute(true); });
  // Tapping the map moves B. A click never fires while scrolling, so the page stays scrollable.
  mapCanvas.addEventListener('click', ev => {
    if (!onMap) return;
    let best = -1, d = 40;
    map.nodes.forEach((p, n) => {
      const [x, y] = project(...p), dd = Math.hypot(x - ev.clientX, y - ev.clientY);
      if (dd < d && adj[n].length) { best = n; d = dd; }
    });
    if (best >= 0 && best !== origin) { dest = best; reroute(false); }
  });

  // Disturbing the field
  let r = 0, psi = 0;
  function disturb(x: number, y: number, radius: number) {
    if (onMap || still) return;
    for (let i = 0; i < N; i++)
      if (Math.hypot(nameT[2 * i] - x, nameT[2 * i + 1] - y) < radius)
        theta[i] = psi + (Math.random() - 0.5) * Math.PI * 1.9;
  }
  addEventListener('pointermove', e => disturb(e.clientX, e.clientY, 46));
  addEventListener('pointerdown', e => disturb(e.clientX, e.clientY, 90));
  $('#scatter').addEventListener('click', () => {
    for (let i = 0; i < N; i++) theta[i] = (Math.random() - 0.5) * Math.PI * 2;
  });

  const history: number[] = [];
  const plot = document.querySelector<HTMLCanvasElement>('#plot');
  let last = performance.now(), frame = 0, sampled = 0;

  function tick(now: number) {
    // Follow elapsed time, so a slow device shows fewer frames and not slower motion.
    const dt = Math.max(0, Math.min(0.5, (now - last) / 1000)); last = now;
    const K = 4, steps = Math.max(1, Math.ceil(dt / 0.05));
    for (let k = 0; k < steps; k++) {
      let sx = 0, sy = 0;
      for (let i = 0; i < N; i++) { sx += Math.cos(theta[i]); sy += Math.sin(theta[i]); }
      r = Math.hypot(sx, sy) / N; psi = Math.atan2(sy, sx);
      for (let i = 0; i < N; i++) theta[i] += (omega[i] + K * r * Math.sin(psi - theta[i])) * dt / steps;
    }

    t = still ? +onMap : clamp(t + (onMap ? dt : -dt) / 1.25);
    const d = field.data;
    for (let i = 0; i < N; i++) {
      const m = ease(clamp((t - delay[i]) / 0.88));
      const rel = theta[i] - psi, ox = (Math.cos(rel) - 1) * spread[i], oy = Math.sin(rel) * spread[i];
      const ca = Math.cos(angle[i]), sa = Math.sin(angle[i]);
      const hx = nameT[2 * i] + ox * ca - oy * sa, hy = nameT[2 * i + 1] + ox * sa + oy * ca;
      const lift = Math.sin(Math.PI * m) * spread[i] * 1.4;
      const c = theme.name[i % theme.name.length], o = i * 7;
      d[o] = hx + (lampT[2 * i] - hx) * m + ca * lift;
      d[o + 1] = hy + (lampT[2 * i + 1] - hy) * m + sa * lift;
      d[o + 2] = (c[0] + (theme.lamp[0] - c[0]) * m) / 255;
      d[o + 3] = (c[1] + (theme.lamp[1] - c[1]) * m) / 255;
      d[o + 4] = (c[2] + (theme.lamp[2] - c[2]) * m) / 255;
      d[o + 5] = 1 + (theme.lampAlpha - 1) * m;
      d[o + 6] = theme.nameSize + (theme.lampSize - theme.nameSize) * m;
    }
    field.draw();

    mapCanvas.style.opacity = String(clamp((t - 0.35) / 0.65));
    if (t > 0.3 && (mapDirty || now - drawStart < 760)) drawMap(now);

    for (sampled += dt; plot && sampled >= 0.1; sampled -= 0.1) { history.push(r); if (history.length > 120) history.shift(); }
    if (frame++ % 6 === 0) {
      for (const el of document.querySelectorAll('.r-value')) el.textContent = r.toFixed(3);
      if (plot && theme.plot) {
        const g = plot.getContext('2d')!;
        g.clearRect(0, 0, plot.width, plot.height);
        g.strokeStyle = theme.plot; g.lineWidth = 3; g.beginPath();
        history.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](i / 119 * plot.width, (1 - v) * (plot.height - 6) + 3));
        g.stroke();
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// The fast path: a plain list of everything, which works without the field.
function setupWork() {
  const dialog = $<HTMLDialogElement>('#work');
  let loaded = false;
  async function open() {
    if (!loaded) {
      loaded = true;
      const items: Work[] = await (await fetch('./work.json')).json();
      const list = $('#work-list');
      let group = '';
      for (const p of items) {
        if (p.group !== group) {
          const head = document.createElement('li');
          head.className = 'group'; head.textContent = group = p.group;
          list.append(head);
        }
        const row = document.createElement('li');
        const h = document.createElement('h3'), s = document.createElement('p'), a = document.createElement('div');
        h.textContent = p.name; s.textContent = p.summary;
        for (const [label, url] of p.links) {
          const link = document.createElement('a');
          link.href = url; link.textContent = label; link.target = '_blank'; link.rel = 'noopener noreferrer';
          a.append(link);
        }
        row.append(h, s, a); list.append(row);
      }
    }
    if (!dialog.open) dialog.showModal();
  }
  for (const b of document.querySelectorAll('[data-work]')) b.addEventListener('click', open);
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'a' && !e.ctrlKey && !e.metaKey && !(e.target instanceof HTMLInputElement)) open();
  });
}
