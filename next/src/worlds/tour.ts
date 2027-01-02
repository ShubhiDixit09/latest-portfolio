// A station told through the project's own screens. The points frame the screen,
// and one slide may hand the whole field to a drawing of its own.
import { $, N, STRIDE, put, rng, still, type Rgb, type World } from '../util';

export type Slide = { label: string; caption: string; shot?: string; src?: string; node?: HTMLElement; demo?: boolean };

const SECONDS = 5;

export function tour(id: string, hue: Rgb, slides: Slide[], demo?: World): World {
  const section = $(`#${id}`), stage = section.querySelector<HTMLElement>('.stage')!;
  stage.classList.add('tour');
  stage.removeAttribute('aria-hidden');
  stage.innerHTML = `<div class="tour-tabs" role="group" aria-label="Screens"></div>
    <div class="tour-view"><div class="frame"><div class="bar" aria-hidden="true"><i></i><i></i><i></i><span></span></div><div class="slides"></div></div></div>
    <p class="tour-caption" aria-live="polite"></p>`;
  const tabs = stage.querySelector<HTMLElement>('.tour-tabs')!, frame = stage.querySelector<HTMLElement>('.frame')!;
  const holder = stage.querySelector<HTMLElement>('.slides')!, caption = stage.querySelector<HTMLElement>('.tour-caption')!;
  const title = stage.querySelector<HTMLElement>('.bar span')!;
  const full = (s: Slide) => s.src ?? `./shots/${s.shot}.webp`;
  const small = (s: Slide) => s.src ?? `./shots/${s.shot}-s.webp`;

  // With no overview of its own, a station opens on every screen at once.
  const shots = slides.filter(s => s.shot || s.src);
  if (!slides.some(s => s.node) && !slides[0].demo) {
    const mosaic = document.createElement('div');
    mosaic.className = 'mosaic';
    for (const [i, s] of shots.entries()) {
      const b = document.createElement('button');
      b.type = 'button';
      b.style.setProperty('--i', String(i));
      b.innerHTML = `<img src="${small(s)}" alt="" width="400" height="250"><span></span>`;
      b.lastElementChild!.textContent = s.label;
      b.addEventListener('click', () => { took = true; show(slides.indexOf(s)); });
      mosaic.append(b);
    }
    slides = [{ label: 'Everything', caption: 'Pick a screen.', node: mosaic }, ...slides];
  }

  let at = -1, clock = 0, took = false, held = false, changed = 0;
  const panes = slides.map(() => document.createElement('div'));
  const buttons = slides.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = s.label;
    if (s.demo) b.className = 'try';
    b.addEventListener('click', () => { took = true; show(i); });
    tabs.append(b);
    panes[i].className = 'pane';
    holder.append(panes[i]);
    return b;
  });
  function fill(i: number) {
    const s = slides[i], pane = panes[i];
    if (pane.childElementCount || s.demo) return;
    if (s.node) { pane.append(s.node); return; }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'zoomable';
    const img = Object.assign(new Image(1280, 800), { src: full(s), alt: s.caption });
    b.append(img);
    b.addEventListener('click', () => {
      const zoom = $<HTMLDialogElement>('#zoom'), big = zoom.querySelector('img')!;
      big.src = full(s); big.alt = s.caption;
      zoom.showModal();
    });
    pane.append(b);
  }
  function show(i: number) {
    at = (i + slides.length) % slides.length;
    clock = 0; changed = performance.now();
    fill(at);
    const s = slides[at];
    panes.forEach((p, k) => { p.classList.toggle('on', k === at); p.inert = k !== at; });
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === at)));
    const b = buttons[at];
    tabs.scrollTo({ left: b.offsetLeft - tabs.clientWidth / 2 + b.offsetWidth / 2, behavior: still ? 'auto' : 'smooth' });
    caption.textContent = s.caption;
    title.textContent = s.label;
    section.dataset.mode = s.demo ? 'demo' : 'tour';
    if (s.demo) demo!.enter();
    world.dirty = true;
  }

  // The frame leans towards a mouse, and the tour waits while one is over it.
  stage.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || still) return;
    held = true;
    const r = frame.getBoundingClientRect();
    frame.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 7}deg`);
    frame.style.setProperty('--rx', `${((r.top + r.height / 2 - e.clientY) / r.height) * 6}deg`);
  });
  stage.addEventListener('pointerleave', () => { held = false; frame.style.setProperty('--rx', '0deg'); frame.style.setProperty('--ry', '0deg'); });
  stage.addEventListener('focusin', () => { took = true; });

  const rand = rng(id.length * 31 + 5);
  const u = Float32Array.from({ length: N }, rand), spread = Float32Array.from({ length: N }, () => rand() - 0.5);
  const now_ = new Float32Array(N * STRIDE), aim = new Float32Array(N * STRIDE);
  let fresh = true, own = true;

  // A mouse parts the points.
  let mx = -999, my = -999;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } }, { passive: true });

  // Points drift around the edge of the screen, and jump outwards when it changes.
  function halo(now: number, out: Float32Array) {
    // The frame's own box, without the lean.
    const view = frame.parentElement!.getBoundingClientRect();
    const w = frame.offsetWidth, h = frame.offsetHeight, x = view.left + (view.width - w) / 2, y = view.top + (view.height - h) / 2;
    const around = 2 * (w + h), since = (now - changed) / 700;
    const burst = still || since >= 1 ? 0 : Math.sin(Math.PI * since) * 38;
    for (let i = 0; i < N; i++) {
      const d = ((u[i] + (still ? 0 : now / 60000)) % 1) * around;
      let px: number, py: number, nx = 0, ny = 0;
      if (d < w) { px = x + d; py = y; ny = -1; }
      else if (d < w + h) { px = x + w; py = y + d - w; nx = 1; }
      else if (d < 2 * w + h) { px = x + w - (d - w - h); py = y + h; ny = 1; }
      else { px = x; py = y + h - (d - 2 * w - h); nx = -1; }
      const off = 7 + spread[i] * spread[i] * 44 + burst * (0.3 + u[(i * 7) % N]);
      let tx = px + nx * off + spread[(i * 3) % N] * 5, ty = py + ny * off + spread[(i * 5) % N] * 5;
      const dx = tx - mx, dy = ty - my, near = dx * dx + dy * dy;
      if (near < 8100 && !still) { const k = 90 / (Math.sqrt(near) || 1) - 1; tx += dx * k * 0.7; ty += dy * k * 0.7; }
      put(out, i, tx, ty, hue, i % 3 ? 0 : 0.55, 2.6);
    }
  }

  const world: World = {
    get dirty() { return own || (!!demo && section.dataset.mode === 'demo' && demo.dirty); },
    set dirty(v: boolean) { own = v; if (demo) demo.dirty = v; },
    layout() { fresh = true; demo?.layout(); world.dirty = true; },
    enter() { took = false; fresh = true; show(0); },
    frame(now, dt, out) {
      const inDemo = !!slides[at]?.demo;
      if (inDemo) demo!.frame(now, dt, aim); else halo(now, aim);
      // Ease between one shape and the next.
      const m = fresh || still ? 1 : Math.min(1, dt * 7);
      for (let i = 0; i < N * STRIDE; i++) now_[i] += (aim[i] - now_[i]) * m;
      fresh = false;
      out.set(now_);
      if (!took && !held && !still && !slides[at].demo) {
        clock += dt;
        if (clock > SECONDS) { let next = at + 1; if (slides[next % slides.length].demo) next++; show(next); }
      }
      stage.style.setProperty('--p', took || still ? '0' : String(Math.min(1, clock / SECONDS)));
    },
    draw(ctx, now) { if (slides[at]?.demo) demo!.draw(ctx, now); },
  };
  return world;
}
