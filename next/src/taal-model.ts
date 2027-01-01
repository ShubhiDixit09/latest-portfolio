// TAAL's arrival and gate-queue model, ported from backend/simulation.py in the taal repository.
// Simplified: the "event conclusion" preset without random noise or the downstream network.
export const VISITORS = 6000;
export const GATE = 150; // people per minute
export const SPREAD = 5; // minutes: standard deviation of the exit pulse
export const PEAK_AT = 20; // minute of the unison peak
export const WAVES = 4;
export const GAP = 12; // minutes between voluntary waves
export const HORIZON = 100;

function pulse(mu: number) {
  const raw = Array.from({ length: HORIZON }, (_, t) => Math.exp(-0.5 * ((t - mu) / SPREAD) ** 2));
  const sum = raw.reduce((a, b) => a + b);
  return raw.map(v => (v * VISITORS) / sum);
}
const base = pulse(PEAK_AT);

export function run(compliance: number) {
  const arrivals = base.map(v => v * (1 - compliance));
  base.forEach((v, t) => {
    for (let w = 0; w < WAVES; w++) arrivals[Math.min(HORIZON - 1, t + w * GAP)] += (v * compliance) / WAVES;
  });
  let q = 0, peakQueue = 0;
  const queue = arrivals.map(a => { q = Math.max(0, q + a - GATE); peakQueue = Math.max(peakQueue, q); return q; });
  // Decision-Phase Index: how tightly the departure times cluster on a one-hour circle.
  let c = 0, s = 0;
  arrivals.forEach((a, t) => { const th = (2 * Math.PI * (t % 60)) / 60; c += a * Math.cos(th); s += a * Math.sin(th); });
  return {
    arrivals, queue, peakQueue,
    peakInflow: Math.max(...arrivals),
    peakWait: peakQueue / GATE,
    index: Math.hypot(c, s) / VISITORS,
    // Average minutes that a visitor who agrees to stagger leaves later.
    delay: (GAP * (WAVES - 1)) / 2,
  };
}
