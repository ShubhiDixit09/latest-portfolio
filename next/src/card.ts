// A project as a box: picture, what it is, and its links. Used by All work and More.
import { el, outside, pathOf, type Work } from './work';

const HUES = ['#3b40c4', '#14734a', '#b25e00', '#6a3dc8', '#0a6f7a', '#bd3b24', '#1d5bbf'];

export function card(w: Work, i: number, heading: 'h2' | 'h3' = 'h3') {
  const page = w.group !== 'Open Source Contributions';
  return el('li', { class: 'box', style: `--hue:${HUES[i % HUES.length]};--i:${i % 9}` },
    w.image ? el('img', { src: `./assets/${w.image}.webp`, alt: '', loading: 'lazy' }) : '',
    el('p', { class: 'kind' }, [w.category, w.kind].filter(Boolean).join(' · ')),
    el(heading, {}, page ? el('a', { href: pathOf(w), class: 'open' }, w.name) : w.name),
    w.tag ? el('p', { class: 'tagline' }, w.tag) : '',
    el('p', {}, w.summary),
    el('div', { class: 'links' }, ...w.links.map(([label, url]) => outside(label, url))));
}
