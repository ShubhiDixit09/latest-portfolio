// A station told through the project's own screens. The screens stand alone,
// and one slide may hand the whole field to a drawing of its own.
import { reel } from '../reel';
import { view } from '../viewer';
import { $, N, STRIDE, put, still, type Rgb, type World } from '../util';

export type Slide = { label: string; caption: string; shot?: string; src?: string; node?: HTMLElement; demo?: boolean };

const SECONDS = 5;

// `open` names the screen a station starts on, when that is not its first tab.
export function tour(id: string, hue: Rgb, slides: Slide[], demo?: World, open?: string): World {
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

  // One tab shows every screen at once. It leads, unless the station opens on something to try.
  const shots = slides.filter(s => s.shot || s.src);
  const mosaic = document.createElement('div');
  mosaic.className = 'mosaic';
  mosaic.style.setProperty('--cols', String(Math.ceil(Math.sqrt(shots.length))));
  for (const [i, s] of shots.entries()) {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.setProperty('--i', String(i));
    b.innerHTML = `<img src="${small(s)}" alt="" width="400" height="250" loading="lazy"><span></span>`;
    b.lastElementChild!.textContent = s.label;
    b.addEventListener('click', () => { took = true; show(slides.indexOf(s)); });
    mosaic.append(b);
  }
  const first = slides[0].demo || slides[0].node ? 1 : 0;
  slides = [...slides.slice(0, first), { label: 'Everything', caption: 'Pick a screen.', node: mosaic }, ...slides.slice(first)];
  tabs.classList.toggle('many', slides.length > 9);

  const start = Math.max(0, slides.findIndex(s => s.label === open));
  let at = -1, clock = 0, took = false, held = false;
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
    if (s.demo) return;
    // A drawn slide may have been lent to the phone's column; take it back.
    if (s.node) { if (s.node.parentElement !== pane) pane.append(s.node); return; }
    if (pane.childElementCount) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'zoomable';
    const img = Object.assign(new Image(1600, 1000), { src: full(s), alt: s.caption });
    b.append(img);
    b.addEventListener('click', () => {
      const pictures = slides.filter(x => x.shot || x.src);
      view(pictures.map(x => ({ src: full(x), label: x.label, caption: x.caption })), pictures.indexOf(s));
    });
    pane.append(b);
  }
  function show(i: number) {
    at = (i + slides.length) % slides.length;
    clock = 0;
    fill(at);
    const next = slides[(at + 1) % slides.length];
    if (next.shot || next.src) new Image().src = full(next);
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

    const now_ = new Float32Array(N * STRIDE), aim = new Float32Array(N * STRIDE);
  let fresh = true, own = true;

  // Beside a screen the points have nothing to add, so they tuck away behind it.
  function rest(out: Float32Array) {
    const view = frame.parentElement!.getBoundingClientRect();
    const x = view.left + view.width / 2, y = view.top + view.height / 2;
    for (let i = 0; i < N; i++) put(out, i, x, y, hue, 0, 0);
  }

  // On an upright phone the tabs give way to one column, and the demo opens from a button.
  const phone = matchMedia('(max-width: 700px) and (orientation: portrait)');
  let column: ReturnType<typeof reel> | undefined;
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'reel-back';
  back.textContent = '← All features';
  back.addEventListener('click', () => toColumn());
  stage.prepend(back);
  function toColumn() {
    if (!column) { // The opening screen leads the column; the rest keep their order.
      const listed = slides.filter(s => s.node !== mosaic).sort((a, b) => Number(b.label === open) - Number(a.label === open));
      column = reel(section, listed, full, i => show(slides.indexOf(listed[i]))); stage.append(column.root); }
    at = -1;
    section.dataset.mode = 'reel';
    column.enter();
    world.dirty = true;
  }

  const world: World = {
    get dirty() { return own || (!!demo && section.dataset.mode === 'demo' && demo.dirty); },
    set dirty(v: boolean) { own = v; if (demo) demo.dirty = v; },
    layout() { fresh = true; demo?.layout(); world.dirty = true; },
    enter() { took = false; fresh = true; if (phone.matches) toColumn(); else show(start); },
    frame(now, dt, out) {
      // Turning the phone, or resizing a window, moves between the column and the tabs.
      if (phone.matches && section.dataset.mode === 'tour') toColumn();
      else if (!phone.matches && section.dataset.mode === 'reel') show(start);
      const inDemo = !!slides[at]?.demo;
      if (inDemo) demo!.frame(now, dt, aim); else rest(aim);
      // Ease between one shape and the next.
      const m = fresh || still ? 1 : Math.min(1, dt * 7);
      for (let i = 0; i < N * STRIDE; i++) now_[i] += (aim[i] - now_[i]) * m;
      fresh = false;
      out.set(now_);
      if (at >= 0 && !took && !held && !still && !slides[at].demo) {
        clock += dt;
        if (clock > SECONDS) { let next = at + 1; if (slides[next % slides.length].demo) next++; show(next); }
      }
      stage.style.setProperty('--p', took || still || at < 0 ? '0' : String(Math.min(1, clock / SECONDS)));
    },
    draw(ctx, now) { if (slides[at]?.demo) demo!.draw(ctx, now); },
  };
  return world;
}
