// The front page is a metro map: one station a project, one hub for where I am now,
// and a train that shows each project's screen as it pulls in.
import { $, N, put, still, type World } from '../util';

type Point = [number, number];
// Where a station sits, and where its name hangs, on the wide map and on the tall one.
type Place = { at: Point; label: [number, number, 'start' | 'middle' | 'end'] };
type Station = { id: string; name: string; shot: string; wide: Place; tall: Place };

const NS = 'http://www.w3.org/2000/svg';
const HUB = 'experience';
const STATIONS: Station[] = [
  { id: 'taal', name: 'TAAL', shot: './shots/taal-twin-s.webp', wide: { at: [60, 70], label: [0, -24, 'middle'] }, tall: { at: [40, 36], label: [0, -16, 'middle'] } },
  { id: 'dharti', name: 'DHARTI', shot: './shots/dharti-map-s.webp', wide: { at: [220, 70], label: [0, -24, 'middle'] }, tall: { at: [134, 36], label: [0, -16, 'middle'] } },
  { id: 'ghartak', name: 'Ghar Tak', shot: './shots/ghartak-routes-s.webp', wide: { at: [430, 330], label: [24, 6, 'start'] }, tall: { at: [250, 240], label: [15, 5, 'start'] } },
  { id: 'muskmelon', name: 'MuskMelon', shot: './shots/muskmelon-now-s.webp', wide: { at: [730, 70], label: [0, -24, 'middle'] }, tall: { at: [316, 36], label: [0, -16, 'middle'] } },
  { id: 'chiraag', name: 'CHIRAAG', shot: './shots/chiraag-route-s.webp', wide: { at: [430, 470], label: [-24, 6, 'end'] }, tall: { at: [250, 305], label: [15, 5, 'start'] } },
  { id: 'grove-vcr', name: 'GROVE-VCR', shot: './shots/grove-pipeline-s.webp', wide: { at: [560, 70], label: [0, -24, 'middle'] }, tall: { at: [250, 100], label: [15, 5, 'start'] } },
  { id: 'chronosync', name: 'ChronoSync', shot: './shots/chronosync-week-s.webp', wide: { at: [70, 300], label: [0, 36, 'middle'] }, tall: { at: [36, 170], label: [0, 27, 'middle'] } },
  { id: 'pramaanbot', name: 'PramaanBot', shot: './assets/pramaanbot-dashboard.webp', wide: { at: [180, 340], label: [0, 36, 'middle'] }, tall: { at: [110, 240], label: [0, 28, 'middle'] } },
  { id: HUB, name: 'You are here', shot: '', wide: { at: [320, 210], label: [-30, -30, 'end'] }, tall: { at: [180, 170], label: [-18, -26, 'end'] } },
];
// Every line runs through the hub, so the train can reach any station without leaving the track.
const LINES: { colour: string; stops: string[] }[] = [
  { colour: '#1e3a8a', stops: ['taal', 'dharti', HUB, 'ghartak', 'chiraag'] },
  { colour: '#e4572e', stops: ['muskmelon', 'grove-vcr', HUB, 'pramaanbot'] },
  { colour: '#12875a', stops: ['chronosync', HUB] },
];
const ORDER = ['taal', 'dharti', 'ghartak', 'muskmelon', 'chiraag', 'grove-vcr', 'chronosync', 'pramaanbot'];

const make = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, ...kids: (Node | string)[]) => {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  node.append(...kids);
  return node;
};
// Metro style: run at 45 degrees first, then straight.
const bend = ([ax, ay]: Point, [bx, by]: Point): Point => {
  const d = Math.min(Math.abs(bx - ax), Math.abs(by - ay));
  return [ax + Math.sign(bx - ax) * d, ay + Math.sign(by - ay) * d];
};

export function home(): World {
  const svg = $<HTMLElement>('#atlas') as unknown as SVGSVGElement;
  const card = $<HTMLAnchorElement>('.stop-card'), picture = card.querySelector('img')!;
  const small = matchMedia('(max-width: 900px), (max-height: 520px)'), touch = matchMedia('(hover: none)');
  const station = (id: string) => STATIONS.find(s => s.id === id)!;
  const place = (id: string) => station(id)[small.matches ? 'tall' : 'wide'];
  const colour = (id: string) => LINES.find(l => l.stops.includes(id))!.colour;
  // The track between two stations of one line, corners included.
  const along = (stops: string[]) => stops.slice(1).reduce<Point[]>((path, id) => {
    const from = path[path.length - 1], to = place(id).at;
    return [...path, bend(from, to), to];
  }, [place(stops[0]).at]);
  function route(a: string, b: string): Point[] {
    const ride = (x: string, y: string) => {
      const line = LINES.find(l => l.stops.includes(x) && l.stops.includes(y));
      if (!line) return null;
      const i = line.stops.indexOf(x), j = line.stops.indexOf(y);
      const path = along(line.stops.slice(Math.min(i, j), Math.max(i, j) + 1));
      return i <= j ? path : path.reverse();
    };
    return ride(a, b) ?? [...ride(a, HUB)!, ...ride(HUB, b)!];
  }

  let here = ORDER[0], train: SVGGElement, moving = 0, steered = false;
  const put_ = ([x, y]: Point, angle: number) => train.setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`);

  function ride(from: string, to: string) {
    cancelAnimationFrame(moving);
    const path = route(from, to);
    const legs = path.slice(1).map((p, i) => ({ a: path[i], b: p, n: Math.hypot(p[0] - path[i][0], p[1] - path[i][1]) })).filter(l => l.n > 0);
    const total = legs.reduce((n, l) => n + l.n, 0);
    const at = (d: number) => {
      let leg = legs[0];
      for (leg of legs) { if (d <= leg.n) break; d -= leg.n; }
      const k = Math.min(1, d / leg.n);
      let angle = Math.atan2(leg.b[1] - leg.a[1], leg.b[0] - leg.a[0]) * 180 / Math.PI;
      if (angle > 90) angle -= 180; else if (angle < -90) angle += 180;
      put_([leg.a[0] + (leg.b[0] - leg.a[0]) * k, leg.a[1] + (leg.b[1] - leg.a[1]) * k], angle);
    };
    if (!legs.length) return;
    if (still) { at(total); return; }
    const time = Math.min(1100, 300 + total * 1.3);
    let start = 0;
    const step = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / time);
      at(total * (t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2));
      if (t < 1) moving = requestAnimationFrame(step);
    };
    moving = requestAnimationFrame(step);
  }

  function show(id: string) {
    const s = station(id);
    for (const a of svg.querySelectorAll('a[data-id]')) a.classList.toggle('on', a.getAttribute('data-id') === id);
    card.setAttribute('href', `#${id}`);
    card.style.setProperty('--c', colour(id));
    picture.src = s.shot;
    picture.alt = `${s.name}, a screen from the project`;
    card.querySelector('.stop-name')!.textContent = s.name;
    card.querySelector('.stop-tag')!.textContent = document.querySelector(`#${id} .tagline`)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    card.classList.remove('swap');
    void card.offsetWidth;
    card.classList.add('swap');
  }
  function go(id: string) {
    if (id === here) return;
    ride(here, id);
    here = id;
    show(id);
  }

  function draw() {
    cancelAnimationFrame(moving);
    svg.setAttribute('viewBox', small.matches ? '0 12 360 306' : '0 0 800 520');
    const lines = LINES.map(l => make('path', { class: 'track-line', pathLength: 1, style: `--c:${l.colour}`, d: 'M' + along(l.stops).map(p => p.join(' ')).join('L') }));
    const r = small.matches ? 8 : 12;
    const stops = STATIONS.map((s, n) => {
      const { at: [x, y], label: [dx, dy, anchor] } = place(s.id), hub = s.id === HUB;
      const a = make('a', { href: `#${s.id}`, 'data-id': s.id, class: hub ? 'hub' : '', style: `--n:${n};--c:${hub ? '#ffd23f' : colour(s.id)}`, 'aria-label': hub ? 'You are here: AI Product Intern at Oxyzen. See experience.' : `${s.name}, open project` },
        make('circle', { class: 'hit', cx: x, cy: y, r: r * 2.4 }),
        ...(hub ? [make('circle', { class: 'pulse', cx: x, cy: y, r: r * 1.8 })] : []),
        make('circle', { class: 'dot', cx: x, cy: y, r: hub ? r * 1.35 : r }),
        make('text', { x: x + dx, y: y + dy, 'text-anchor': anchor }, s.name),
        ...(hub ? [make('text', { x: x + dx, y: y + dy + (small.matches ? 13 : 17), 'text-anchor': anchor }, 'AI Product Intern, Oxyzen')] : []));
      if (!hub) {
        const pick = () => { steered = true; go(s.id); };
        a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(); });
        a.addEventListener('focus', pick);
        // On a touch screen the first tap shows the station; a second one opens it.
        a.addEventListener('click', e => { if (touch.matches && here !== s.id) { e.preventDefault(); pick(); } });
      }
      return a;
    });
    const w = small.matches ? 22 : 34, h = small.matches ? 11 : 16;
    train = make('g', { 'aria-hidden': 'true', 'pointer-events': 'none' },
      make('rect', { class: 'car', x: -w / 2, y: -h / 2, width: w, height: h, rx: h / 2.4 }),
      ...[-1, 0, 1].map(i => make('rect', { class: 'window', x: i * w / 4 - w / 14, y: -h / 5, width: w / 7, height: h / 2.5, rx: 1 })));
    svg.replaceChildren(...lines, ...stops, train);
    put_(place(here).at, 0);
    show(here);
  }
  draw();
  small.addEventListener('change', draw);
  card.addEventListener('pointerenter', () => { steered = true; });
  card.addEventListener('focus', () => { steered = true; });

  // Until someone takes over, the train works its way round on its own.
  if (!still) setInterval(() => {
    const d = document.body.dataset;
    if (!steered && d.screen === 'home' && !d.page && !document.hidden && !document.querySelector('dialog[open]'))
      go(ORDER[(ORDER.indexOf(here) + 1) % ORDER.length]);
  }, 3000);

  return {
    dirty: false,
    layout() {},
    enter() {},
    draw() {},
    frame(_now, _dt, out) {
      for (let i = 0; i < N; i++) put(out, i, innerWidth / 2, innerHeight / 2, [36, 72, 184], 0, 0);
    },
  };
}
