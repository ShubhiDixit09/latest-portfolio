// The fast path: a plain list of everything, which works without the field.
import { el, outside, pathOf, type Work } from './work';
import { $ } from './util';

export function list(items: Work[]) {
  const dialog = $<HTMLDialogElement>('#work'), ul = $('#work-list');
  let group = '';
  for (const w of items) {
    if (w.group !== group) ul.append(el('li', { class: 'group' }, group = w.group));
    const name = w.group === 'Open Source Contributions' ? w.name : el('a', { href: pathOf(w) }, w.name);
    ul.append(el('li', {}, el('h3', {}, name), el('p', {}, w.summary),
      el('div', {}, ...w.links.map(([label, url]) => outside(label, url)))));
  }
  const open = () => { if (!document.querySelector('dialog[open]')) dialog.showModal(); };
  for (const b of document.querySelectorAll('[data-work]')) b.addEventListener('click', open);
  ul.addEventListener('click', e => { if ((e.target as Element).closest('a[href^="#"]')) dialog.close(); });
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'a' && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLInputElement)) open();
  });
}
