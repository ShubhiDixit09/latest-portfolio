// One popup per project, each with its own address.
import { el, outside, pathOf, type Record_, type Work } from './work';
import { $ } from './util';

export function popup(items: Work[], certificates: Record_['credentials'], stations: string[], onClose: () => void) {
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
      w.tag ? el('p', { class: 'tagline' }, w.tag) : '',
      el('p', { class: 'ask' }, n?.ask ?? w.title ?? ''),
      el('p', {}, w.summary),
      el('div', { class: 'actions' }, stations.includes(w.id) ? el('a', { href: `#${w.id}`, class: 'primary' }, 'See it on the line') : '', ...w.links.map(([label, url], i) => outside(label, url, i || stations.includes(w.id) ? 'secondary' : 'primary'))),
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

  function renderCertificate([title, issuer, date, image, kind, status, badge]: Record_['credentials'][number]) {
    const full = (name: string) => `./assets/${name}.webp`;
    body.replaceChildren(
      el('p', { class: 'kind' }, `${kind} · ${status}`),
      el('h2', { id: 'project-name', class: 'certificate-title' }, title),
      el('p', {}, [issuer, date].filter(Boolean).join(' · ')),
      el('img', { src: full(image), alt: `${title} certificate` }),
      el('div', { class: 'actions' }, outside('Open full image', full(image), 'primary'), badge ? outside('View badge', full(badge), 'secondary') : ''),
    );
    dialog.scrollTop = 0;
  }

  function show(id: string, title: string, draw: () => void) {
    if (id !== shown) draw();
    shown = id;
    document.title = `${title} — Shubhi Dixit`;
    if (!dialog.open) { opener = document.activeElement as HTMLElement; dialog.showModal(); }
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
    has: (kind: string, id: string) => (kind === 'certificate' ? certificates.some(c => c[3] === id)
      : (kind === 'project' || kind === 'competition') && withPage.some(w => w.id === id)),
    open(kind: string, id: string) {
      if (kind === 'certificate') {
        const c = certificates.find(x => x[3] === id)!;
        show(id, c[0], () => renderCertificate(c));
      } else {
        const w = withPage.find(p => p.id === id)!;
        show(id, w.name, () => render(w));
      }
    },
    close() {
      if (!dialog.open) return;
      dialog.close(); shown = '';
      opener?.focus();
    },
  };
}
