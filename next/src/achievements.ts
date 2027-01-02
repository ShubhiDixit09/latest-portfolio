// The achievements wall: solid type on a dark ground, each figure counting up as it arrives.
import { el, type Record_ } from './work';
import { $, still } from './util';

// The certificate that goes with a milestone, where there is one.
const PROOF: Record<string, string> = { Guessapalooza: 'invictus_winner', VibeWright: 'viberight' };

export function achievements(data: Record_) {
  const figures: { node: HTMLElement; value: number; places: number; suffix: string }[] = [];
  $('#wall').append(...data.milestones.map(([value, title, context, group], i) => {
    const [, digits, suffix] = value.match(/^([\d.]+)(.*)$/) ?? ['', '', value];
    const number = el('b', {}, value);
    if (digits) figures.push({ node: number, value: +digits, places: digits.split('.')[1]?.length ?? 0, suffix });
    const proof = data.credentials.find(c => c[3] === PROOF[title]);
    const card = el('li', { style: `--i:${i}` },
      el('p', { class: 'tag' }, group), number, el('h2', {}, title), el('p', {}, context),
      proof ? el('a', { href: `#certificate/${proof[3]}` }, el('img', { src: `./assets/${proof[3]}-thumb.webp`, alt: '', loading: 'lazy' }), 'View certificate') : '');
    card.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || still) return;
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.cssText = `--i:${i};--x:${x * 100}%;--y:${y * 100}%;--ry:${(x - 0.5) * 8}deg;--rx:${(0.5 - y) * 8}deg`;
    });
    card.addEventListener('pointerleave', () => { card.style.cssText = `--i:${i}`; });
    return card;
  }));

  let run = 0;
  return () => {
    cancelAnimationFrame(run);
    if (still) return;
    const began = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - began) / 1400), e = 1 - (1 - k) ** 4;
      for (const f of figures) f.node.textContent = (f.value * e).toFixed(f.places) + f.suffix;
      if (k < 1) run = requestAnimationFrame(step);
    };
    run = requestAnimationFrame(step);
  };
}
