// A station on an upright phone: one column to scroll, with every feature full width.
import { el } from './work';
import { still } from './util';
import { view, type Shot } from './viewer';
import type { Slide } from './worlds/tour';

export function reel(section: HTMLElement, slides: Slide[], full: (s: Slide) => string, play: (i: number) => void) {
  const card = section.querySelector('.card')!;
  const text = (q: string) => card.querySelector(q)?.textContent ?? '';
  const features = slides.filter(s => !s.demo);
  const shots: Shot[] = features.filter(s => s.shot || s.src).map(s => ({ src: full(s), label: s.label, caption: s.caption }));

  const actions = el('div', { class: 'actions' }, ...[...card.querySelectorAll('.actions > a')].map(a => a.cloneNode(true) as Node));
  const demo = slides.findIndex(s => s.demo);
  const tryIt = demo < 0 ? null : el('button', { type: 'button', class: 'reel-demo' }, el('span', {}, '▶'), ` ${slides[demo].label === 'Try it' ? 'Play with the live demo' : slides[demo].label === 'The gains' ? 'See the gains' : slides[demo].label.replace('▸', '').trim()}`);
  tryIt?.addEventListener('click', () => play(demo));

  const count = el('b', {}, `${features.length} features`), bar = el('i');
  // The station opens on its name, then moves down to the features by itself.
  let glide = 0;
  const items = features.map((s, i) => {
    const li = el('li', { style: `--i:${i}` },
      el('p', { class: 'num' }, String(i + 1).padStart(2, '0')),
      el('h2', {}, s.label),
      el('p', {}, s.caption));
    if (s.shot || s.src) {
      const b = el('button', { type: 'button', class: 'shot', 'aria-label': `Enlarge ${s.label}` },
        el('img', { src: full(s), alt: s.caption, width: '1600', height: '1000', loading: 'lazy' }), el('span', { 'aria-hidden': 'true' }, '⤢'));
      b.addEventListener('click', () => view(shots, shots.findIndex(x => x.src === full(s))));
      li.append(b);
    }
    return { li, slide: s };
  });

  const root = el('div', { class: 'reel' },
    el('div', { class: 'reel-hero' },
      el('p', { class: 'reel-name' }, text('h1')),
      el('p', { class: 'reel-tag' }, text('.tagline')),
      el('p', {}, text('.notice')),
      actions, tryIt,
      el('p', { class: 'reel-fine' }, [...card.querySelectorAll('.fine')].filter(p => !p.closest('.demo-only')).map(p => p.textContent).join(' '))),
    el('div', { class: 'reel-progress' }, el('strong', {}, text('h1')), count, el('span', {}, bar)),
    el('ol', {}, ...items.map(x => x.li)));

  const seen = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); }
  }, { root, rootMargin: '0px 0px -8% 0px' });
  for (const { li } of items) seen.observe(li);

  root.addEventListener('scroll', () => {
    const line = root.getBoundingClientRect().top + root.clientHeight * 0.55;
    const n = items.filter(x => x.li.getBoundingClientRect().top < line).length;
    count.textContent = n ? `${n} of ${items.length}` : `${items.length} features`;
    bar.style.width = `${(n / items.length) * 100}%`;
  }, { passive: true });

  const progress = root.querySelector('.reel-progress')!;
  // A finger or wheel on the column means the reader is steering, so it stays where they put it.
  for (const type of ['pointerdown', 'touchstart', 'wheel', 'keydown'])
    root.addEventListener(type, () => clearTimeout(glide), { passive: true });

  return {
    root,
    // The drawn features (cards, the search box) exist once, so they are borrowed while the reel shows.
    enter() {
      for (const { li, slide } of items) if (slide.node) li.append(slide.node);
      root.scrollTo({ top: 0, behavior: 'instant' });
      clearTimeout(glide);
      glide = window.setTimeout(() => {
        const top = progress.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop + 4;
        root.scrollTo({ top, behavior: still ? 'instant' : 'smooth' });
      }, 700);
    },
  };
}
