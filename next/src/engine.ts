// One field of points, moved between worlds. The address bar says which station we are at.
import { Field } from './field';
import { $, N, STRIDE, clamp, ease, still, type World } from './util';

export function engine(load: Record<string, () => Promise<World>>, onScreen: (id: string) => void) {
  const canvas = $<HTMLCanvasElement>('#map'), ctx = canvas.getContext('2d')!;
  let field: Field | null = null;
  try { field = new Field($<HTMLCanvasElement>('#field'), N, false); }
  catch { document.body.classList.add('no-field'); }

  const target = new Float32Array(N * STRIDE), from = new Float32Array(N * STRIDE);
  const delay = new Float32Array(N), swirl = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    delay[i] = Math.random() * 0.14;
    const a = Math.random() * Math.PI * 2, d = 20 + Math.random() ** 2 * 120;
    swirl[2 * i] = Math.cos(a) * d; swirl[2 * i + 1] = Math.sin(a) * d;
  }

  const built = new Map<string, World>();
  let current = '', world: World | undefined, paused = false, t = 1, W = 0, H = 0, last = performance.now();
  const laidOut = new Set<string>();

  function layoutCurrent() {
    if (laidOut.has(current)) return;
    laidOut.add(current);
    world!.layout();
  }

  // A station's code is built the first time it is visited.
  async function go(id: string) {
    if (id === current) return;
    const first = !current;
    current = id;
    document.body.dataset.screen = id;
    for (const s of document.querySelectorAll<HTMLElement>('.screen')) { s.inert = s.id !== id; s.classList.toggle('on', s.id === id); }
    onScreen(id);
    let next = built.get(id);
    if (!next) built.set(id, next = await load[id]());
    if (current !== id) return;
    world = next;
    if (field) from.set(field.data);
    t = first || still ? 1 : 0;
    laidOut.delete(id);
    layoutCurrent();
    world.enter();
    world.dirty = true;
    ctx.clearRect(0, 0, W, H);
  }

  function resize() {
    const w = innerWidth, h = innerHeight;
    // A phone's address bar changes the height only; keep the picture still then.
    if (w === W && Math.abs(h - H) < 120) return;
    W = w; H = h;
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    field?.resize(W, H);
    laidOut.clear();
    if (world) { layoutCurrent(); world.dirty = true; }
  }
  addEventListener('resize', resize);
  resize();

  let cost = 0;
  function tick(now: number) {
    // Follow elapsed time, so a slow device shows fewer frames and not slower motion.
    const dt = Math.max(0, Math.min(0.5, (now - last) / 1000)); last = now;
    const began = performance.now();
    if (!world || paused) { requestAnimationFrame(tick); return; }
    t = clamp(t + dt / 1.3);
    world.frame(now, dt, target);
    if (field) {
      if (t >= 1) field.data.set(target);
      else {
        const d = field.data;
        for (let i = 0; i < N; i++) {
          const m = ease(clamp((t - delay[i]) / 0.86)), lift = Math.sin(Math.PI * m), o = i * STRIDE;
          for (let k = 0; k < STRIDE; k++) d[o + k] = from[o + k] + (target[o + k] - from[o + k]) * m;
          d[o] += swirl[2 * i] * lift; d[o + 1] += swirl[2 * i + 1] * lift;
        }
      }
      field.draw();
    }
    canvas.style.opacity = String(clamp((t - 0.35) / 0.65));
    if (t > 0.3 && world.dirty) {
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = ctx.lineJoin = 'round';
      world.dirty = false;
      world.draw(ctx, now);
    }
    cost += (performance.now() - began - cost) * 0.05;
    document.body.dataset.frameMs = cost.toFixed(1);
    requestAnimationFrame(tick);
  }

  return {
    go,
    // Reading pages cover the field, so stop drawing it.
    pause(value: boolean) { paused = value; if (!value && world) world.dirty = true; },
    start: () => requestAnimationFrame(tick),
  };
}
