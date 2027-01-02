// The name, held together by Kuramoto oscillators: one per point.
import { textTargets } from '../field';
import { $, N, put, still, type Rgb, type World } from '../util';

const COLOURS: Rgb[] = [[123, 30, 58], [123, 30, 58], [150, 37, 74], [184, 76, 108]];

export function home(): World {
  const theta = new Float32Array(N), omega = new Float32Array(N), spread = new Float32Array(N), angle = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    theta[i] = still ? 0 : (Math.random() - 0.5) * 1.1;
    const g = Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random());
    omega[i] = still ? 0 : g * 0.22;
    spread[i] = 8 + Math.random() ** 2 * 90;
    angle[i] = Math.random() * Math.PI * 2;
  }
  let targets: Float32Array = new Float32Array(N * 2), r = 1, psi = 0, ticks = 0;

  function disturb(x: number, y: number, radius: number) {
    if (document.body.dataset.screen !== 'home' || still) return;
    for (let i = 0; i < N; i++)
      if (Math.hypot(targets[2 * i] - x, targets[2 * i + 1] + at - $('#home').scrollTop - y) < radius)
        theta[i] = psi + (Math.random() - 0.5) * Math.PI * 1.9;
  }
  addEventListener('pointermove', e => disturb(e.clientX, e.clientY, 46));
  addEventListener('pointerdown', e => disturb(e.clientX, e.clientY, 90));
  $('#scatter').addEventListener('click', () => {
    for (let i = 0; i < N; i++) theta[i] = (Math.random() - 0.5) * Math.PI * 2;
  });

  let at = 0;
  return {
    dirty: false,
    layout() {
      at = $('#home').scrollTop;
      targets = textTargets([...document.querySelectorAll<HTMLElement>('#name span')], N);
    },
    enter() {},
    draw() {},
    frame(_now, dt, out) {
      const K = 4, steps = Math.max(1, Math.ceil(dt / 0.05));
      for (let k = 0; k < steps; k++) {
        let sx = 0, sy = 0;
        for (let i = 0; i < N; i++) { sx += Math.cos(theta[i]); sy += Math.sin(theta[i]); }
        r = Math.hypot(sx, sy) / N; psi = Math.atan2(sy, sx);
        for (let i = 0; i < N; i++) theta[i] += (omega[i] + K * r * Math.sin(psi - theta[i])) * dt / steps;
      }
      const size = innerWidth < 700 ? 2.7 : 4.3;
      // The points stay on the letters when the opening screen is scrolled.
      const lift = at - $('#home').scrollTop;
      for (let i = 0; i < N; i++) {
        // Zero offset when a point is in phase with the rest.
        const rel = theta[i] - psi, ox = (Math.cos(rel) - 1) * spread[i], oy = Math.sin(rel) * spread[i];
        const ca = Math.cos(angle[i]), sa = Math.sin(angle[i]);
        put(out, i, targets[2 * i] + ox * ca - oy * sa, targets[2 * i + 1] + lift + ox * sa + oy * ca, COLOURS[i % 4], 1, size);
      }
      if (ticks++ % 6 === 0) $('#sync').textContent = r.toFixed(3);
    },
  };
}
