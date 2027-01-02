// The fast path: everything as boxes, with the other sections as tiles. Works without the field.
import { card } from './card';
import { el, type Work } from './work';
import { $ } from './util';

const SECTIONS = [
  ['experience', 'Experience', '#7b1e3a'], ['record', 'Achievements', '#7b1e3a'], ['timeline', 'Timeline', '#7b1e3a'], ['certificates', 'Certificates', '#7b1e3a'], ['kaggle', 'Kaggle', '#7b1e3a'],
  ['open-source', 'Open source', '#7b1e3a'], ['about', 'About', '#7b1e3a'], ['contact', 'Contact', '#7b1e3a'],
];

export function list(items: Work[]) {
  const dialog = $<HTMLDialogElement>('#work'), filter = $<HTMLInputElement>('#work-filter');
  $('#tiles').append(...SECTIONS.map(([id, name, hue]) => el('a', { href: `#${id}`, style: `--hue:${hue}` }, name)));

  const groups = [...new Set(items.map(w => w.group))].map(name => {
    const boxes = items.filter(w => w.group === name).map((w, i) => ({ node: card(w, i), text: [w.name, w.summary, w.category, w.kind, ...(w.stack ?? [])].join(' ').toLowerCase() }));
    const section = el('section', {}, el('h2', {}, name), el('ul', { class: 'cards' }, ...boxes.map(b => b.node)));
    return { section, boxes };
  });
  const none = el('p', { hidden: '' }, 'Nothing matches that.');
  $('#work-list').append(...groups.map(g => g.section), none);
  filter.addEventListener('input', () => {
    const q = filter.value.trim().toLowerCase();
    for (const g of groups) {
      for (const b of g.boxes) b.node.hidden = !b.text.includes(q);
      g.section.hidden = g.boxes.every(b => b.node.hidden);
    }
    none.hidden = groups.some(g => !g.section.hidden);
  });

  const open = () => { if (!document.querySelector('dialog[open]')) dialog.showModal(); };
  for (const b of document.querySelectorAll('[data-work]')) b.addEventListener('click', open);
  dialog.addEventListener('click', e => { if ((e.target as Element).closest('a[href^="#"]')) dialog.close(); });
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'a' && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLInputElement)) open();
  });
}
