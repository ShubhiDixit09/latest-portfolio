import { tour } from './tour';
import { s } from './facts';
// 6,000 points leave the Red Fort, queue at one gate and walk to the metro.
import { GATE, GAP, HORIZON, PEAK_AT, SPREAD, VISITORS, WAVES, run } from '../taal-model';
import { $, N, put, still, type Rgb, type World } from '../util';

const INSIDE: Rgb = [170, 62, 52], WAITING: Rgb = [214, 72, 38], LATER: Rgb = [10, 132, 106], GONE: Rgb = [196, 126, 20], WALL: Rgb = [110, 114, 114];
const WALK = 4; // sim minutes from the fort to the gate, and from the gate to the metro

// Inverse normal CDF (Acklam's approximation), so departure times follow the same pulse.
function probit(p: number): number {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - 0.02425) return -probit(1 - p);
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// A seeded shuffle, so the same people agree to wait every time.
let seed = 42;
const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

export const taal = () => tour('taal', [123, 30, 58], [
  { label: 'Try it', caption: 'A simplified run of the gate queue. Move the slider.', demo: true },
  s('Overview', 'taal-overview', 'One crowd, all at once or in waves, with the measures that change.'),
  s('Sync dial', 'taal-dpi', 'How bunched the exit times are, on a clock face.'),
  s('Corridor twin', 'taal-twin', 'The gate, metro, e-rickshaws, chargers and feeder, minute by minute.'),
  s('With and without', 'taal-parallel', 'Same crowd and seed, compared, including the extra waiting.'),
  s('Cascade lag', 'taal-cascade', 'How long before the surge reaches the metro, chargers and grid.'),
  s('Resident Shield', 'taal-shield', 'Options that push crowds into residential lanes are rejected.'),
  s('What-if lab', 'taal-whatif', 'Change crowd, compliance and heat, then run 100 trials.'),
  s('Visitor pass', 'taal-visitor', 'A visitor is offered a later wave, and may decline.'),
  s('Transit and energy', 'taal-systems', 'Metro line relief and a modelled transformer.'),
  s('Places', 'taal-places', 'Other places to send a wave, with shaded routes.'),
  s('Your data', 'taal-data', 'Add a street or upload counts, with personal columns stripped.'),
  s('Validation', 'taal-validation', 'Checks on where the method fails, on synthetic data.'),
], crowd());

function crowd(): World {
  const order = Array.from({ length: VISITORS }, (_, i) => i);
  for (let i = VISITORS - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const base = new Float32Array(VISITORS), willing = new Float32Array(VISITORS), wave = new Uint8Array(VISITORS);
  const jx = new Float32Array(N), jy = new Float32Array(N);
  for (let k = 0; k < VISITORS; k++) {
    const i = order[k];
    base[i] = PEAK_AT + SPREAD * probit((k + 0.5) / VISITORS);
    willing[i] = rand(); wave[i] = k % WAVES;
  }
  for (let i = 0; i < N; i++) { jx[i] = rand(); jy[i] = rand(); }

  const arrive = new Float32Array(VISITORS), exit = new Float32Array(VISITORS), rank = new Int32Array(VISITORS);
  const sorted = new Int32Array(VISITORS);
  let result = run(0), unison = result, compliance = 0, clock = PEAK_AT - 8, paused = false, ticks = 0;
  let box = { x: 0, y: 0, w: 1, h: 1 }, crowdH = 1;

  function schedule() {
    result = run(compliance);
    for (let i = 0; i < VISITORS; i++) {
      arrive[i] = base[i] + (willing[i] < compliance ? wave[i] * GAP : 0);
      sorted[i] = i;
    }
    sorted.sort((a, b) => arrive[a] - arrive[b]);
    let free = 0;
    for (let k = 0; k < VISITORS; k++) {
      const i = sorted[k];
      exit[i] = free = Math.max(arrive[i], free + 1 / GATE);
      rank[i] = k;
    }
    $('#t-share-value').textContent = `${Math.round(compliance * 100)}%`;
    $('#t-inflow').textContent = `${Math.round(result.peakInflow)}/min`;
    $('#t-queue').textContent = Math.round(result.peakQueue).toLocaleString('en-IN');
    $('#t-wait').textContent = `${result.peakWait.toFixed(1)} min`;
    $('#t-index').textContent = result.index.toFixed(2);
    world.dirty = true;
  }

  const slider = $<HTMLInputElement>('#t-share');
  slider.addEventListener('input', () => { compliance = +slider.value / 100; schedule(); });
  $('#t-pause').addEventListener('click', e => {
    paused = !paused;
    (e.currentTarget as HTMLElement).textContent = paused ? 'Play' : 'Pause';
  });

  const world: World = {
    dirty: true,
    layout() {
      const r = $('#taal .tour-view').getBoundingClientRect();
      box = { x: r.left, y: r.top, w: r.width, h: r.height };
      crowdH = box.h * 0.62;
      world.dirty = true;
    },
    enter() {
      world.layout();
      clock = still ? PEAK_AT + 6 : PEAK_AT - 9;
      schedule();
    },
    frame(_now, dt, out) {
      if (!paused && !still) {
        clock += dt * 5; // five simulated minutes a second
        const end = compliance > 0 ? 75 : 62;
        if (clock > end) clock = PEAK_AT - 14;
      }
      const { x, y, w } = box;
      const fortW = w * 0.24, gateX = x + w * 0.66, metroX = x + w * 0.96, midY = y + crowdH * 0.54;
      let passed = 0;
      while (passed < VISITORS && exit[sorted[passed]] <= clock) passed++;
      // The queue fills rows back from the gate, so its size can be seen.
      const rows = Math.max(12, Math.floor((crowdH * 0.66) / 5)), colW = Math.min(6, (w * 0.36) / Math.ceil(VISITORS / rows));
      for (let i = 0; i < VISITORS; i++) {
        const fx = x + jx[i] * fortW, fy = y + crowdH * 0.12 + jy[i] * crowdH * 0.84;
        const colour = willing[i] < compliance && wave[i] > 0 ? LATER : INSIDE;
        if (clock < arrive[i] - WALK) {
          put(out, i, fx, fy, colour, 0.8, 2.4);
        } else if (clock < exit[i]) {
          const place = Math.max(0, rank[i] - passed);
          const qx = gateX - 8 - Math.floor(place / rows) * colW - jx[i] * 2;
          const qy = midY - (rows * 5) / 2 + (place % rows) * 5 + jy[i] * 2;
          const m = Math.min(1, (clock - (arrive[i] - WALK)) / WALK);
          put(out, i, fx + (qx - fx) * m, fy + (qy - fy) * m, m >= 1 ? WAITING : colour, 1, 2.8);
        } else {
          const m = Math.min(1, (clock - exit[i]) / WALK);
          put(out, i, gateX + (metroX - gateX) * m + jx[i] * 8, midY + (jy[i] - 0.5) * (16 + m * crowdH * 0.5), GONE, (1 - m) * 0.9, 2.6);
        }
      }
      // The remaining points build the gate wall.
      const spare = N - VISITORS;
      for (let i = VISITORS; i < N; i++) {
        const k = i - VISITORS, upper = k % 2 === 0, f = Math.floor(k / 2) / (spare / 2);
        const gap = 16, reach = crowdH * 0.42 - gap;
        put(out, i, gateX + (Math.floor(jx[i] * 3) - 1) * 4, midY + (upper ? -1 : 1) * (gap + f * reach), WALL, 0.9, 3.2);
      }
      if (ticks++ % 4 === 0) {
        const t = Math.max(0, Math.floor(clock));
        const minutes = Math.max(0, t - PEAK_AT + 5); // the show ends at 21:00, five minutes before the peak
        $('#t-clock').textContent = `${21 + Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
        $('#t-now').textContent = Math.round(result.queue[Math.min(HORIZON - 1, t)]).toLocaleString('en-IN');
      }
      world.dirty = true; // the time cursor moves
    },
    draw(ctx) {
      const { x, w, h } = box, top = box.y + crowdH + 24, height = h - crowdH - 40, end = 80;
      const max = unison.peakInflow * 1.06;
      const X = (t: number) => x + (t / end) * w, Y = (v: number) => top + height - (v / max) * height;
      ctx.font = '600 13px "Bricolage Grotesque Variable", sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#50547d';
      // The fort's battlements along the top of the crowd.
      const wall = w * 0.24, merlon = wall / 12, base = box.y + 30;
      ctx.beginPath(); ctx.moveTo(x - 6, box.y + crowdH); ctx.lineTo(x - 6, base); ctx.lineTo(x, base);
      for (let i = 0; i < 12; i += 2) { const a = x + i * merlon; ctx.lineTo(a, base - 9); ctx.quadraticCurveTo(a + merlon / 2, base - 15, a + merlon, base - 9); ctx.lineTo(a + merlon, base); ctx.lineTo(a + 2 * merlon, base); }
      ctx.strokeStyle = 'rgba(189,59,36,.8)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillText('Red Fort', x, box.y + 10);
      ctx.fillText('Gate', x + w * 0.66 - 14, box.y + 10);
      ctx.textAlign = 'right';
      ctx.fillText('Metro', x + w, box.y + 10);
      ctx.textAlign = 'left';
      ctx.fillText('People reaching the gate each minute', x, top - 6);
      const area = (data: number[], fill: string, stroke: string, dash: number[]) => {
        ctx.beginPath();
        ctx.moveTo(X(0), Y(0));
        for (let t = 0; t <= end; t++) ctx.lineTo(X(t), Y(data[t]));
        ctx.lineTo(X(end), Y(0));
        ctx.fillStyle = fill; ctx.fill();
        ctx.setLineDash(dash); ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
      };
      area(unison.arrivals, 'rgba(170,62,52,.10)', 'rgba(170,62,52,.55)', [4, 4]);
      area(result.arrivals, 'rgba(243,162,27,.28)', '#c97a00', []);
      ctx.strokeStyle = '#1d5bbf'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, Y(GATE)); ctx.lineTo(x + w, Y(GATE)); ctx.stroke();
      ctx.fillStyle = '#1d5bbf'; ctx.textAlign = 'right';
      ctx.fillText(`Gate capacity ${GATE}/min`, x + w, Y(GATE) - 6);
      ctx.strokeStyle = '#181b42'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(clock), top); ctx.lineTo(X(clock), top + height); ctx.stroke();
    },
  };
  schedule();
  unison = run(0);
  return world;
}
