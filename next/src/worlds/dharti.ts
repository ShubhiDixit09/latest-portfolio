// A made-up corridor of 100 m parcels. The road can only be built across unbroken, fully documented land.
import { $, N, boxOf, font, put, rng, type Rgb, type World } from '../util';

const SEGMENTS = 40; // 4 km
const DOCS = ['Gazette notification', 'Survey sketch', 'Payment advice', 'Possession record'];
const ROAD: Rgb = [140, 226, 170], CUT: Rgb = [255, 93, 125], BEYOND: Rgb = [122, 120, 190];
const PER = N / SEGMENTS;

// The sweep from DHARTI's pci_engine: the longest unbroken ready run over the corridor length.
export function continuity(ready: boolean[]) {
  let run = 0, best = 0, total = 0, fromStart = 0, open = true;
  for (const ok of ready) {
    run = ok ? run + 1 : 0; best = Math.max(best, run); total += ok ? 1 : 0;
    if (!ok) open = false; else if (open) fromStart++;
  }
  return { longest: best, total, fromStart, pci: (best / ready.length) * 100 };
}

export function dharti(): World {
  const have = Array.from({ length: SEGMENTS }, () => DOCS.map(() => true));
  const ready = () => have.map(d => d.every(Boolean));
  const rand = rng(7), jx = new Float32Array(N), jy = new Float32Array(N);
  for (let i = 0; i < N; i++) { jx[i] = rand(); jy[i] = rand() - 0.5; }
  let selected = 23, cols = 10, box = boxOf('#dharti .stage');
  const seg: { x: number; y: number; w: number; h: number }[] = [];

  const boxes = DOCS.map((name, i) => {
    const input = document.createElement('input');
    input.type = 'checkbox'; input.checked = true;
    const label = document.createElement('label');
    label.append(input, ` ${name}`);
    $('#d-docs').append(label);
    input.addEventListener('change', () => { have[selected][i] = input.checked; update(); });
    return input;
  });
  const at = (k: number) => `${(k / 10).toFixed(1)}–${((k + 1) / 10).toFixed(1)} km`;
  function update() {
    boxes.forEach((b, i) => (b.checked = have[selected][i]));
    const c = continuity(ready());
    $('#d-where').textContent = at(selected);
    $('#d-start').textContent = `${(c.fromStart / 10).toFixed(1)} km`;
    $('#d-total').textContent = `${(c.total / 10).toFixed(1)} km`;
    $('#d-pci').textContent = `${Math.round(c.pci)}%`;
    world.dirty = true;
  }
  const choose = (k: number) => { selected = (k + SEGMENTS) % SEGMENTS; update(); };
  $('#d-prev').addEventListener('click', () => choose(selected - 1));
  $('#d-next').addEventListener('click', () => choose(selected + 1));
  $('#d-reset').addEventListener('click', () => { have.forEach(d => d.fill(true)); update(); });
  $('#map').addEventListener('click', ev => {
    if (document.body.dataset.screen !== 'dharti') return;
    const { clientX: x, clientY: y } = ev as MouseEvent;
    const k = seg.findIndex(s => x >= s.x && x <= s.x + s.w && y >= s.y - 14 && y <= s.y + s.h + 14);
    if (k >= 0) choose(k);
  });

  const world: World = {
    dirty: true,
    layout() {
      box = boxOf('#dharti .stage');
      cols = box.w < 560 ? 8 : 10;
      const rows = SEGMENTS / cols, rowH = box.h / rows, w = box.w / cols;
      for (let k = 0; k < SEGMENTS; k++) {
        const row = Math.floor(k / cols), col = row % 2 ? cols - 1 - (k % cols) : k % cols;
        seg[k] = { x: box.x + col * w, y: box.y + row * rowH + rowH * 0.3, w, h: Math.min(46, rowH * 0.4) };
      }
      world.dirty = true;
    },
    enter() { update(); },
    frame(now, _dt, out) {
      const r = ready(), { fromStart } = continuity(r);
      for (let i = 0; i < N; i++) {
        const k = Math.floor(i / PER), s = seg[k];
        const open = k < fromStart, dir = Math.floor(k / cols) % 2 ? -1 : 1;
        // Traffic moves along the buildable road and halts at the first missing paper.
        const u = open ? (jx[i] + now / 2600) % 1 : jx[i];
        const colour = !r[k] ? CUT : open ? ROAD : BEYOND;
        put(out, i, s.x + (dir > 0 ? u : 1 - u) * s.w, s.y + s.h / 2 + jy[i] * s.h * (r[k] ? 1 : 1.5), colour, r[k] ? (open ? 0.95 : 0.55) : 0.9, open ? 3.2 : 2.6);
      }
    },
    draw(ctx) {
      font(ctx, 12);
      ctx.textAlign = 'left';
      seg.forEach((s, k) => {
        ctx.strokeStyle = k === selected ? '#f4efff' : 'rgba(150,146,214,.28)';
        ctx.lineWidth = k === selected ? 2.5 : 1;
        ctx.strokeRect(s.x + 1, s.y - 8, s.w - 2, s.h + 16);
        if (k % cols === 0) {
          const right = Math.floor(k / cols) % 2;
          ctx.fillStyle = '#c9c5f0'; ctx.textAlign = right ? 'right' : 'left';
          ctx.fillText(`${(k / 10).toFixed(1)} km`, right ? s.x + s.w : s.x, s.y - 15);
        }
      });
    },
  };
  update();
  return world;
}
