// A small model written for this page: scouts search, a relay links them to camp,
// and when the ridge cuts the radio, one drone carries their messages across.
import { $, N, boxOf, font, put, rng, still, type Rgb, type World } from '../util';

const TEAL: Rgb = [110, 226, 232], AMBER: Rgb = [255, 190, 92], ROCK: Rgb = [122, 112, 176], WHITE: Rgb = [244, 239, 255];
const DRONES = 5, PER_DRONE = 420, TRAIL = 2400, CAMP = 500, PACKETS = 900;
type P = { x: number; y: number };

export function jeevanmesh(): World {
  const rand = rng(5), j = Float32Array.from({ length: N * 2 }, rand);
  let box = boxOf('#jeevanmesh .stage'), tall = false;
  let cut = false, t = 0, clock = 0, waiting = 0, carried = 0, delivered = 0, ticks = 0;
  // Positions as fractions along the camp-to-search axis (u) and across it (v).
  const pos: P[] = [{ x: 0.74, y: 0.35 }, { x: 0.74, y: 0.7 }, { x: 0.34, y: 0.5 }, { x: 0.56, y: 0.5 }, { x: 0.22, y: 0.82 }];
  const button = $('#j-cut');

  // The axis runs left to right, or top to bottom on a tall screen.
  const at = (u: number, v: number): P => (tall ? { x: box.x + v * box.w, y: box.y + u * box.h } : { x: box.x + u * box.w, y: box.y + v * box.h });

  function roles() {
    const relay = cut ? 'Relay blocked' : 'Relay';
    return ['Scout', 'Scout', relay, cut ? 'Carrier' : relay, 'Reserve'];
  }
  function report() {
    $('#j-link').textContent = cut ? 'Cut' : 'Up';
    $('#j-wait').textContent = String(Math.round(waiting));
    $('#j-done').textContent = String(Math.round(delivered));
  }
  button.addEventListener('click', () => {
    cut = !cut; t = 0;
    button.textContent = cut ? 'Restore the radio link' : 'Cut the radio link';
    if (!cut) { delivered += waiting + carried; waiting = carried = 0; }
    // With reduced motion, show the outcome at once: the carrier on its way, some reports still waiting.
    if (still) {
      if (cut) { waiting = 2; carried = 4; pos[3] = { x: 0.46, y: 0.14 }; } else pos[3] = { x: 0.56, y: 0.5 };
    }
    report(); world.dirty = true;
  });

  function step(dt: number) {
    clock += dt; t += dt;
    for (let s = 0; s < 2; s++) {
      // An outward spiral that starts again from the likeliest spot.
      const r = 0.02 + ((clock * 0.02 + s * 0.07) % 0.14), th = clock * 1.5 + s * Math.PI;
      pos[s] = { x: 0.79 + Math.cos(th) * r, y: 0.32 + s * 0.38 + Math.sin(th) * r * 1.2 };
    }
    // Each scout files a report every 1.5 seconds.
    const fresh = dt / 0.75;
    if (!cut) {
      delivered += fresh;
      pos[3] = { x: 0.56, y: 0.5 };
    } else {
      waiting += fresh;
      // The carrier shuttles: load on the search side, cross above the ridge, unload at camp.
      const phase = (t % 5) / 5, out = phase < 0.5, m = Math.abs(phase - 0.5) * 2;
      pos[3] = { x: 0.24 + 0.44 * m, y: 0.5 - Math.sin(Math.PI * m) * 0.36 };
      if (!out && m < 0.9) { if (!carried) { carried = waiting; waiting = 0; } }
      if (out && m < 0.15) { delivered += carried; carried = 0; }
    }
  }

  const world: World = {
    dirty: true,
    layout() { box = boxOf('#jeevanmesh .stage'); tall = box.h > box.w * 1.1; world.dirty = true; },
    enter() { report(); },
    frame(_now, dt, out) {
      step(still ? 0 : dt);
      let i = 0;
      const dot = (p: P, radius: number, c: Rgb, alpha: number, size: number) => {
        const r = Math.sqrt(j[2 * i]) * radius, th = j[2 * i + 1] * Math.PI * 2;
        put(out, i++, p.x + Math.cos(th) * r, p.y + Math.sin(th) * r, c, alpha, size);
      };
      const size = Math.max(8, Math.min(box.w, box.h) * 0.035);
      pos.forEach((p, d) => { for (let k = 0; k < PER_DRONE; k++) dot(at(p.x, p.y), size, d === 3 && cut ? AMBER : TEAL, 0.9, 2.8); });
      // Ground already covered by the scouts.
      for (let k = 0; k < TRAIL; k++) {
        const s = k % 2, f = (k / TRAIL) * 11 * Math.PI, r = 0.02 + (f / (11 * Math.PI)) * 0.14;
        dot(at(0.79 + Math.cos(f + s * Math.PI) * r, 0.32 + s * 0.38 + Math.sin(f + s * Math.PI) * r * 1.2), 3, ROCK, 0.5, 2.4);
      }
      for (let k = 0; k < CAMP; k++) dot(at(0.06, 0.5), size * 1.7, WHITE, 0.85, 2.8);
      // Reports: each is a small bright knot, waiting with the scouts, riding with the carrier, or at camp.
      for (let k = 0; k < PACKETS; k++) {
        const n = Math.floor(k / 60);
        const here = n < Math.ceil(waiting) ? at(0.9, 0.12 + n * 0.055) : n < Math.ceil(waiting + carried) ? at(pos[3].x, pos[3].y - 0.08)
          : at(0.06 + (n % 5) * 0.012, 0.64 + Math.floor(n / 5) * 0.04);
        const shown = n < Math.ceil(waiting + carried + Math.min(delivered, 15 - waiting - carried));
        dot(here, 4, AMBER, shown ? 0.95 : 0, 3);
      }
      // What is left builds the ridge that stands between camp and the search area.
      while (i < N) {
        const f = j[2 * i], h = j[2 * i + 1];
        const p = at(0.45 + (h - 0.5) * 0.07 * (1 - Math.abs(f - 0.5)), cut ? 0.22 + f * 0.78 : 0.72 + f * 0.28);
        put(out, i++, p.x, p.y, ROCK, 0.75, 3);
      }
      if (ticks++ % 8 === 0) report();
      world.dirty = true;
    },
    draw(ctx) {
      const names = roles();
      ctx.lineWidth = 1.5; ctx.setLineDash([4, 6]); ctx.strokeStyle = 'rgba(110,226,232,.65)';
      const link = (p: P, q: P) => { const u = at(p.x, p.y), v = at(q.x, q.y); ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke(); };
      const camp = { x: 0.06, y: 0.5 };
      if (!cut) { link(camp, pos[2]); link(pos[2], pos[3]); link(pos[3], pos[0]); link(pos[3], pos[1]); }
      else { link(camp, pos[2]); link(pos[0], pos[1]); }
      ctx.setLineDash([]);
      const size = Math.max(8, Math.min(box.w, box.h) * 0.035);
      font(ctx, 12); ctx.textAlign = 'center'; ctx.fillStyle = '#f4efff';
      pos.forEach((p, d) => { const u = at(p.x, p.y); ctx.fillText(names[d], u.x, u.y - size - 8); });
      const c = at(camp.x, camp.y); ctx.fillText('Camp', c.x, c.y - size * 1.7 - 8);
      world.dirty = true;
    },
  };
  return world;
}
