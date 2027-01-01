// GROVE-VCR's 20 held-out questions, one disc each. Per-question results are the recorded ones.
import results from '../data/grove.csv?raw';
import { $, N, boxOf, font, put, rng, still, type Rgb, type World } from '../util';

// outputs/locked_20_grove_recovered_results.csv from the project's repository, in question order.
const rows = results.trim().split(/\r?\n/).slice(1).map(line => line.split(','));
const column = (n: number) => rows.map(r => r[n] === 'True');
const ANSWER = column(1);
const RATIONALE = { off: column(2), on: column(3) };
const BOTH = { off: column(4), on: column(5) };
// Question numbers whose explanation the crop changed.
const changedTo = (right: boolean) => RATIONALE.on.flatMap((ok, q) => (ok === right && RATIONALE.off[q] !== right ? [q + 1] : [])).join(' and ');
// The first prototype has totals only.
const FIRST = [12, 8, 3];
const RIGHT: Rgb = [190, 160, 255], WRONG: Rgb = [96, 92, 160], GAINED: Rgb = [127, 240, 200], LOST: Rgb = [255, 93, 125];
const ROWS = ['Answer', 'Rationale', 'Both'];

export function grove(): World {
  const rand = rng(3), a = new Float32Array(N), d = new Float32Array(N);
  for (let i = 0; i < N; i++) { a[i] = rand() * Math.PI * 2; d[i] = rand(); }
  const crop = $<HTMLInputElement>('#g-crop');
  let first = false, box = boxOf('#grove-vcr .stage'), per = 10, radius = 12;
  const discs: [number, number][] = [];

  function state() {
    const key = crop.checked ? 'on' : 'off';
    return [ANSWER, RATIONALE[key], BOTH[key]].map((bits, row) => bits.map((ok, q) => (first ? q < FIRST[row] : ok)));
  }
  function update() {
    const s = state();
    s.forEach((row, i) => ($(`#g-${i}`).textContent = `${row.filter(Boolean).length}/20`));
    $('#g-note').textContent = first
      ? 'First prototype. Only its totals were recorded, so the discs are filled in order.'
      : crop.checked ? `Crop on: questions ${changedTo(true)} gain an explanation, question ${changedTo(false)} loses one.` : 'Full frame only.';
    $('#g-first').setAttribute('aria-pressed', String(first));
    world.dirty = true;
  }
  crop.addEventListener('change', () => { first = false; update(); });
  $('#g-first').addEventListener('click', () => { first = !first; update(); });

  const world: World = {
    dirty: true,
    layout() {
      box = boxOf('#grove-vcr .stage');
      per = box.w < 640 ? 10 : 20;
      const lines = 20 / per, groupH = box.h / 3, cell = box.w / per;
      const gap = Math.min(cell, (groupH - 36) / lines);
      radius = Math.min(cell, gap) * 0.38;
      for (let row = 0; row < 3; row++)
        for (let q = 0; q < 20; q++)
          discs[row * 20 + q] = [box.x + (q % per) * cell + cell / 2, box.y + row * groupH + 28 + Math.floor(q / per) * gap + gap / 2];
      world.dirty = true;
    },
    enter() { update(); },
    frame(now, _dt, out) {
      const s = state();
      for (let i = 0; i < N; i++) {
        const k = i % 60, row = Math.floor(k / 20), q = k % 20, ok = s[row][q];
        const bits = [ANSWER, RATIONALE.off, BOTH.off][row];
        const changed = !first && crop.checked && ok !== bits[q];
        // A right answer fills its disc. A wrong one stays a ring.
        const r = radius * (ok ? Math.sqrt(d[i]) : 0.86 + d[i] * 0.14);
        const colour = changed ? (ok ? GAINED : LOST) : ok ? RIGHT : WRONG;
        const pulse = changed && !still ? 1 + Math.sin(now / 260) * 0.12 : 1;
        put(out, i, discs[k][0] + Math.cos(a[i]) * r * pulse, discs[k][1] + Math.sin(a[i]) * r * pulse, colour, ok || changed ? 0.95 : 0.8, 2.6);
      }
    },
    draw(ctx) {
      font(ctx, 14);
      ctx.fillStyle = '#c9c5f0'; ctx.textAlign = 'left';
      ROWS.forEach((name, row) => ctx.fillText(name, box.x, box.y + (row * box.h) / 3 + 16));
    },
  };
  update();
  return world;
}
