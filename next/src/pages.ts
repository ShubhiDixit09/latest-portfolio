// The reading pages: certificates, Kaggle, open source and the skills on the about page.
import { el, outside, pathOf, type Record_, type Work } from './work';
import { card } from './card';
import { STOPS } from './metro';
import { $ } from './util';

export function pages(items: Work[], data: Record_) {
  const filters = $('#credential-filters'), grid = $('#credentials');
  const kinds = ['All', ...new Set(data.credentials.map(c => c[4]))];
  function certificates(active: string) {
    grid.replaceChildren(...data.credentials.filter(c => active === 'All' || c[4] === active).map(([title, issuer, date, image, , status]) =>
      el('a', { class: 'credential', href: `#certificate/${image}` },
        el('img', { src: `./assets/${image}-thumb.webp`, alt: '', loading: 'lazy' }),
        el('span', {}, el('small', {}, status), el('b', {}, title), el('small', {}, [issuer, date].filter(Boolean).join(' · '))))));
    for (const b of filters.children) b.setAttribute('aria-pressed', String(b.textContent === active));
  }
  filters.append(...kinds.map(k => {
    const b = el('button', { type: 'button' }, k);
    b.addEventListener('click', () => certificates(k));
    return b;
  }));
  certificates('All');

  // Each stop says what it is, right under its name.
  for (const w of items) if (w.tag) document.getElementById(`${w.id}-name`)?.after(el('p', { class: 'tagline' }, w.tag));

  $('#competitions').append(...items.filter(w => w.group === 'Kaggle Competitions').map(w =>
    el('li', {},
      el('div', {}, el('h2', {}, el('a', { href: pathOf(w) }, w.name)), el('p', { class: 'tagline' }, w.tag ?? ''), el('p', {}, w.summary),
        el('div', { class: 'links' }, ...w.links.map(([label, url]) => outside(label, url)))),
      w.notes ? el('p', { class: 'fact' }, el('b', {}, w.notes.fact[0]), el('span', {}, w.notes.fact[1])) : '')));

  // Grouped as the contributions file groups them.
  const groups = new Map<string, Work[]>();
  for (const w of items.filter(w => w.group === 'Open Source Contributions')) groups.set(w.category!, [...(groups.get(w.category!) ?? []), w]);
  $('#contributions').append(...[...groups].map(([name, entries]) =>
    el('section', {}, el('h2', {}, name), ...entries.map(w =>
      el('article', w.related ? { class: 'merged' } : {},
        el('div', {}, el('p', { class: 'fine' }, w.title ?? ''), el('h3', {}, w.name)),
        el('div', {}, el('p', {}, w.summary), el('div', { class: 'links' }, ...w.links.map(([label, url]) => outside(label, url)))),
        el('p', { class: 'status' }, w.kind ?? ''),
        ...(w.related ? [
          el('ol', { class: 'highlights' }, ...(w.highlights ?? []).map(([n, text, url]) => el('li', {}, outside(`${n}  ${text}`, url)))),
          el('details', {}, el('summary', {}, `All ${w.related.length} merged pull requests`),
            el('ul', {}, ...w.related.map(r => el('li', {}, outside(`#${r.number}  ${r.title}`, r.url))))),
        ] : []))))));

  // Each skill points to the projects whose stack names it.
  const projects = items.filter(w => w.stack);
  for (const dd of document.querySelectorAll('#skills dd')) {
    const used = dd.textContent!.split(', ').flatMap(skill => {
      const found = projects.filter(p => p.stack!.some(s => s.toLowerCase() === skill.toLowerCase()));
      return found.length ? [el('li', {}, el('b', {}, skill), ...found.map(p => el('a', { href: pathOf(p) }, p.name)))] : [];
    });
    if (used.length) dd.append(el('ul', {}, ...used));
  }

  // Every project without a station, in the same order.
  const all = items.filter(w => w.group === 'Projects');
  $('#more-list').append(...all.filter(w => !STOPS.includes(w.id)).map((w, i) => card(w, i, 'h2')));

  const live = new Image();
  live.addEventListener('load', () => $<HTMLImageElement>('#activity').src = live.src, { once: true });
  live.src = 'https://raw.githubusercontent.com/ShubhiDixit09/latest-portfolio/main/assets/github-activity.svg';
}
