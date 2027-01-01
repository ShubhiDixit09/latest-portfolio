// One popup per project, each with its own address.
import { el, outside, pathOf, type Work } from './work';
import { $ } from './util';

export function popup(items: Work[], onClose: () => void) {
  const dialog = $<HTMLDialogElement>('#project'), body = $('#project-body');
  const withPage = items.filter(w => w.group !== 'Open Source Contributions');
  let opener: HTMLElement | null = null, shown = '';

  function render(w: Work) {
    const n = w.notes, d = n?.detail;
    const peers = withPage.filter(p => p.group === w.group), at = peers.indexOf(w);
    const step = (to: number) => peers[(at + to + peers.length) % peers.length];
    const section = (heading: string, ...content: (Node | string)[]) => el('section', {}, el('h3', {}, heading), ...content);
    body.replaceChildren(
      el('p', { class: 'kind' }, `${w.category} · ${w.kind}`),
      el('h2', { id: 'project-name' }, w.name),
      el('p', { class: 'ask' }, n?.ask ?? w.title ?? ''),
      el('p', {}, w.summary),
      el('div', { class: 'actions' }, ...w.links.map(([label, url], i) => outside(label, url, i ? 'secondary' : 'primary'))),
      w.image ? el('img', { src: `./assets/${w.image}.webp`, alt: `${w.name} interface preview` }) : '',
      n ? el('p', { class: 'fact' }, el('b', {}, n.fact[0]), el('span', {}, n.fact[1])) : '',
      section('What I worked on', el('p', {}, w.build ?? '')),
      n ? section(n.figure, el('ol', { class: 'steps' }, ...n.steps.map(([t, text]) => el('li', {}, el('h4', {}, t), el('p', {}, text))))) : '',
      d?.metrics ? section(d.heading, el('dl', { class: 'metrics' }, ...d.metrics.map(([v, l]) => el('div', {}, el('dt', {}, l), el('dd', {}, v))))) : '',
      d?.measures ? section(d.heading,
        el('dl', { class: 'metrics' }, ...d.measures.map(([l, a, b]) => el('div', {}, el('dt', {}, l), el('dd', {}, `${a}% → ${b}%`)))),
        el('p', { class: 'fine' }, `Baseline → with grounded views. ${d.caption ?? ''}`)) : '',
      section('Evidence & scope', el('p', {}, w.evidence ?? '')),
      section('Technologies', el('ul', { class: 'stack' }, ...(w.stack ?? []).map(s => el('li', {}, s)))),
      el('nav', { class: 'pager', 'aria-label': 'Other projects' },
        el('a', { href: pathOf(step(-1)) }, `← ${step(-1).name}`), el('a', { href: pathOf(step(1)) }, `${step(1).name} →`)),
    );
    dialog.scrollTop = 0;
  }

  // Paging replaces the history entry, so Close and Back return to where the visitor was.
  body.addEventListener('click', e => {
    const link = (e.target as Element).closest('.pager a');
    if (link) { e.preventDefault(); location.replace(link.getAttribute('href')!); }
  });
  dialog.addEventListener('cancel', e => { e.preventDefault(); onClose(); });
  dialog.addEventListener('click', e => { if (e.target === dialog) onClose(); });
  $('#project-close').addEventListener('click', onClose);

  return {
    has: (id: string) => withPage.some(w => w.id === id),
    open(id: string) {
      const w = withPage.find(p => p.id === id)!;
      if (id !== shown) render(w);
      shown = id;
      document.title = `${w.name} — Shubhi Dixit`;
      if (!dialog.open) { opener = document.activeElement as HTMLElement; dialog.showModal(); }
    },
    close() {
      if (!dialog.open) return;
      dialog.close(); shown = '';
      document.title = 'Shubhi Dixit — Project portfolio';
      opener?.focus();
    },
  };
}
