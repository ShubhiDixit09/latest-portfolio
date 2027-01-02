import { tour } from './tour';
import { facts, s } from './facts';
// GROVE-VCR's 20 held-out questions, one disc each: how many the first prototype
// got right, and how many more the final system does. All three scores went up.
import results from '../data/grove.csv?raw';
import { $, N, boxOf, font, put, rng, still, type Rgb, type World } from '../util';

// outputs/locked_20_grove_recovered_results.csv from the project's repository, in question order.
const rows = results.trim().split(/\r?\n/).slice(1).map(line => line.split(','));
const right = (n: number) => rows.filter(r => r[n] === 'True').length;
const FINAL = { crop: [right(1), right(3), right(5)], full: [right(1), right(2), right(4)] };
// The first prototype has totals only.
const FIRST = [12, 8, 3];
const OLD: Rgb = [106, 61, 200], NEW: Rgb = [10, 145, 100], WRONG: Rgb = [170, 172, 204];
const ROWS = ['Answer  Q→A', 'Rationale  QA→R', 'Both  Q→AR'];

export const grove = () => tour('grove-vcr', [30, 58, 138], [
  { label: 'The gains', caption: 'Twenty questions held out from training, before and after.', demo: true },
  s('Two stages', 'grove-pipeline', 'It picks an answer, locks it, then ranks the reasons. From the repository.'),
  facts('What is new', 'The parts that made the difference.', [
    ['Question-guided crop', 'Looks again at only the people and objects the question names.'],
    ['Answer lock', 'The reason cannot talk it out of its answer.'],
    ['Learned ranker', 'Five features per reason, including how far ahead of the others it is.'],
    ['Backbone', 'A frozen, 4-bit Qwen2.5-VL 3B. Nothing is typed by hand at run time.'],
  ]),
  facts('Same-snapshot test', 'Against the sequential baseline on the final 20 questions.', [
    ['Answer', '80% before, 80% with GROVE'],
    ['Rationale', '50% before, 55% with GROVE'],
    ['Both', '40% before, 40% with GROVE'],
  ]),
  facts('What was rejected', 'Tried, saved and left out when it did not help.', [
    ['Blur test', 'Counterfactual blurring of the image.'],
    ['Reciprocal check', 'Verifying the answer from the reason.'],
    ['Entailment scoring', 'Scoring whether a reason follows from the answer.'],
    ['Answer reranking', 'Changing the answer after seeing reasons.'],
  ]),
], discsWorld());

function discsWorld(): World {
  const rand = rng(3), a = new Float32Array(N), d = new Float32Array(N);
  for (let i = 0; i < N; i++) { a[i] = rand() * Math.PI * 2; d[i] = rand(); }
  const crop = $<HTMLInputElement>('#g-crop');
  let gained = false, wait = 0, box = { x: 0, y: 0, w: 1, h: 1 }, per = 10, radius = 12;
  const discs: [number, number][] = [];
  const now_ = () => (crop.checked ? FINAL.crop : FINAL.full);

  function update() {
    now_().forEach((n, i) => {
      $(`#g-${i}`).textContent = `${FIRST[i] * 5} → ${n * 5}%`;
      $(`#g-${i}-more`).textContent = `${FIRST[i]} → ${n} of 20`;
    });
    $('#g-note').textContent = crop.checked
      ? 'The crop alone adds one explanation. The rest of the gain comes from the whole pipeline.'
      : 'Without the crop: one explanation fewer.';
    world.dirty = true;
  }
  const replay = () => { gained = still; wait = 0; world.dirty = true; };
  crop.addEventListener('change', update);
  $('#g-replay').addEventListener('click', replay);

  const world: World = {
    dirty: true,
    layout() {
      box = boxOf('#grove-vcr .tour-view');
      per = box.w < 640 ? 10 : 20;
      const lines = 20 / per, groupH = box.h / 3, cell = box.w / per;
      const gap = Math.min(cell, (groupH - 48) / lines);
      radius = Math.min(cell, gap) * 0.38;
      for (let row = 0; row < 3; row++)
        for (let q = 0; q < 20; q++)
          discs[row * 20 + q] = [box.x + (q % per) * cell + cell / 2, box.y + row * groupH + 40 + Math.floor(q / per) * gap + gap / 2];
      world.dirty = true;
    },
    enter() { world.layout(); update(); replay(); },
    frame(now, dt, out) {
      // Show where it started, then light up what was gained.
      if (!gained && (wait += dt) > 1.4) { gained = true; world.dirty = true; }
      const final = now_();
      for (let i = 0; i < N; i++) {
        const k = i % 60, row = Math.floor(k / 20), q = k % 20;
        const old = q < FIRST[row], extra = !old && gained && q < final[row], ok = old || extra;
        const r = radius * (ok ? Math.sqrt(d[i]) : 0.86 + d[i] * 0.14);
        const pulse = extra && !still ? 1 + Math.sin(now / 300 - q / 2) * 0.1 : 1;
        put(out, i, discs[k][0] + Math.cos(a[i]) * r * pulse, discs[k][1] + Math.sin(a[i]) * r * pulse, extra ? NEW : ok ? OLD : WRONG, ok ? 0.95 : 0.8, 2.6);
      }
    },
    draw(ctx) {
      const final = now_(), narrow = box.w < 640;
      ctx.textBaseline = 'alphabetic';
      ROWS.forEach((name, row) => {
        const y = box.y + (row * box.h) / 3 + 26;
        ctx.textAlign = 'left'; ctx.fillStyle = '#50547d'; font(ctx, narrow ? 13 : 16);
        ctx.fillText(name, box.x, y);
        ctx.textAlign = 'right'; font(ctx, narrow ? 18 : 28, 800);
        const total = gained ? final[row] : FIRST[row];
        ctx.fillStyle = '#6a3dc8';
        const plus = gained ? `  +${(final[row] - FIRST[row]) * 5} points` : '';
        ctx.fillStyle = gained ? '#0a7a54' : '#6a3dc8';
        ctx.fillText(`${total * 5}%${plus}`, box.x + box.w, y);
      });
    },
  };
  return world;
}
