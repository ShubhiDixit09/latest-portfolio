// MuskMelon's dated records. A question asked "as of" a date may only use what existed by then.
import records from '../data/muskmelon.json';
import { $, N, boxOf, font, put, rng, type Rgb, type World } from '../util';

type Rec = { d: string; k?: string; text?: string; source?: string };
const LANES = [['ai', 'AI'], ['mars', 'Mars'], ['crypto', 'Crypto'], ['', 'Other']];
const KNOWN: Rgb = [196, 232, 112], PICK: Rgb = [255, 255, 255], LATER: Rgb = [104, 100, 170];
const month = (d: string) => (+d.slice(0, 4) - 2010) * 12 + +d.slice(5, 7) - 1;
const LAST = 15 * 12 + 11;

export function muskmelon(): World {
  const all = records as Rec[];
  const rand = rng(11), a = new Float32Array(N), d = new Float32Array(N);
  for (let i = 0; i < N; i++) { a[i] = rand() * Math.PI * 2; d[i] = Math.sqrt(rand()); }
  const slider = $<HTMLInputElement>('#m-date');
  let topic = 'crypto', box = boxOf('#muskmelon .stage');
  const lane = (r: Rec) => (r.k ? LANES.findIndex(l => l[0] === r.k) : 3);
  const X = (m: number) => box.x + 60 + (m / LAST) * (box.w - 72);
  const Y = (l: number) => box.y + (box.h - 30) * (0.12 + l * 0.25);

  // The newest record on the topic that is not newer than the chosen date.
  const retrieve = (asOf: number) => all.filter(r => r.k === topic && month(r.d) <= asOf).at(-1);

  function update() {
    const asOf = +slider.value, hit = retrieve(asOf);
    const when = new Date(2010, asOf).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    $('#m-when').textContent = when;
    $('#m-meta').textContent = hit ? `Record dated ${hit.d} · ${hit.source}` : `Nothing on this topic by ${when}`;
    $('#m-text').textContent = hit ? hit.text! : 'With no dated evidence, the honest answer is that it does not know.';
    $('#m-count').textContent = `${all.filter(r => month(r.d) <= asOf).length} of ${all.length}`;
    world.dirty = true;
  }
  slider.max = String(LAST);
  slider.addEventListener('input', update);
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-topic]'))
    b.addEventListener('click', () => {
      topic = b.dataset.topic!;
      for (const o of document.querySelectorAll('[data-topic]')) o.setAttribute('aria-pressed', String(o === b));
      update();
    });

  const world: World = {
    dirty: true,
    layout() { box = boxOf('#muskmelon .stage'); world.dirty = true; },
    enter() { update(); },
    frame(_now, _dt, out) {
      const asOf = +slider.value, hit = retrieve(asOf), per = Math.floor(N / all.length);
      const radius = Math.max(6, Math.min(17, box.w / 55));
      for (let i = 0; i < N; i++) {
        const r = all[Math.min(all.length - 1, Math.floor(i / per))];
        const known = month(r.d) <= asOf, l = lane(r), picked = r === hit;
        const size = radius * (picked ? 1.7 : r.k === topic ? 1.15 : 0.7);
        // Records from the future sink to the bottom edge, out of reach.
        const y = known ? Y(l) : box.y + box.h - 12;
        put(out, i, X(month(r.d)) + Math.cos(a[i]) * d[i] * size, y + Math.sin(a[i]) * d[i] * size * (known ? 1 : 0.4),
          picked ? PICK : known ? KNOWN : LATER, picked ? 1 : known ? (r.k === topic ? 0.9 : 0.4) : 0.55, 2.8);
      }
    },
    draw(ctx) {
      font(ctx, 13);
      ctx.textAlign = 'left';
      LANES.forEach(([id, name], l) => {
        ctx.fillStyle = id === topic ? '#f4efff' : '#8f8cc4';
        ctx.fillText(name, box.x, Y(l) + 4);
        ctx.strokeStyle = 'rgba(150,146,214,.2)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(X(0), Y(l)); ctx.lineTo(X(LAST), Y(l)); ctx.stroke();
      });
      const x = X(+slider.value);
      ctx.strokeStyle = '#c4e870'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, box.y); ctx.lineTo(x, box.y + box.h - 24); ctx.stroke();
      ctx.fillStyle = '#8f8cc4'; ctx.textAlign = 'center';
      for (const year of [2010, 2015, 2020, 2025]) ctx.fillText(String(year), X((year - 2010) * 12), box.y + box.h + 8);
    },
  };
  update();
  return world;
}
