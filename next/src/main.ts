import '@fontsource-variable/hanken-grotesk';
import '@fontsource/stix-two-text/latin-400-italic.css';
import '@fontsource/stix-two-text/latin-600-italic.css';
import '@fontsource/stix-two-text/latin-700.css';
import './site.css';
import { engine } from './engine';
import { list } from './list';
import { metro, STOPS, WORLDS } from './metro';
import { achievements } from './achievements';
import { pages } from './pages';
import { experience } from './experience';
import { popup } from './popup';
import { $ } from './util';
import { outside, recordData, work } from './work';
import { home } from './worlds/home';

const PAGES = ['more', 'experience', 'record', 'certificates', 'kaggle', 'open-source', 'about', 'contact'];

async function start() {
  const [items, data] = await Promise.all([work, recordData]);
  await document.fonts.load('800 100px "Hanken Grotesk Variable"');
  await document.fonts.ready;

  list(items);
  pages(items, data);
  experience();
  const celebrate = achievements(data);
  // Try it, See the repo and the other links come from the same data as the popups.
  for (const box of document.querySelectorAll<HTMLElement>('[data-links]')) {
    const id = box.dataset.links!, w = items.find(p => p.id === id)!;
    const details = Object.assign(document.createElement('a'), { className: 'secondary', href: `#project/${id}`, textContent: 'Details' });
    box.prepend(...w.links.map(([label, url]) => outside(label, url, label === 'Try it' ? 'primary' : 'secondary')), details);
  }

  const move = metro(items);
  // Each station's code arrives when someone first visits it.
  const worlds = engine({
    home: async () => home(),
    taal: () => import('./worlds/taal').then(m => m.taal()),
    dharti: () => import('./worlds/screens').then(m => m.dharti()),
    ghartak: () => import('./worlds/screens').then(m => m.ghartak()),
    muskmelon: () => import('./worlds/screens').then(m => m.muskmelon()),
    pramaanbot: () => import('./worlds/pramaanbot').then(m => m.pramaanbot()),
    chiraag: () => import('./worlds/chiraag').then(m => m.chiraag()),
    'grove-vcr': () => import('./worlds/grove').then(m => m.grove()),
    chronosync: () => import('./worlds/chronosync').then(m => m.chronosync()),
  }, move);

  // A soft light that follows the mouse, and a screenshot shown large closes on any click.
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    document.body.style.setProperty('--mx', `${e.clientX}px`);
    document.body.style.setProperty('--my', `${e.clientY}px`);
  }, { passive: true });

  // On a wide screen the page links sit in the header; on a narrow one they fold into a menu.
  const menu = $<HTMLDetailsElement>('#menu'), wide = matchMedia('(min-width: 1000px)');
  const fold = () => { menu.open = wide.matches; };
  wide.addEventListener('change', fold);
  fold();
  // A choice closes the menu, including the one for where you already are.
  menu.addEventListener('click', e => { if (!wide.matches && (e.target as Element).closest('a')) menu.open = false; });

  let station = 'home', under = '#home', inside = false, onPopup = false, moved = false;
  const project = popup(items, data.credentials, STOPS, () => {
    // Opened from within the site: go back. Opened from a shared link: stay where we are.
    if (inside) history.back(); else location.hash = under;
  });

  function showPage(id: string) {
    for (const p of document.querySelectorAll<HTMLElement>('.page')) p.hidden = p.id !== id;
    if (id) document.body.dataset.page = id; else delete document.body.dataset.page;
    worlds.pause(!!id);
    if (id === 'record') celebrate();
    move(id === 'more' ? 'more' : station);
    const heading = id ? $(`#${id} h1`).textContent : station === 'home' ? '' : $(`#${station} h1`).textContent;
    document.title = heading ? `${heading.replace(/\.$/, '')} — Shubhi Dixit` : 'Shubhi Dixit — Project portfolio';
    for (const a of document.querySelectorAll('header nav a[href^="#"]')) {
      const target = a.getAttribute('href')!.slice(1);
      if (target === (id || station)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
  }

  function route() {
    let [kind, id] = location.hash.slice(1).split('/');
    if (kind === 'project' && id === 'mergetober') { location.replace('#open-source'); return; }
    if (project.has(kind, id)) {
      // A shared link: put something behind the popup.
      if (!document.body.dataset.screen) {
        worlds.go(station = WORLDS.includes(id) ? id : 'home');
        showPage(kind === 'certificate' ? 'certificates' : '');
        under = kind === 'certificate' ? '#certificates' : `#${station}`;
      }
      // Only a popup reached from within the site can be closed by going back.
      if (!onPopup) inside = moved;
      onPopup = true;
      project.open(kind, id);
      return;
    }
    onPopup = false;
    project.close();
    // Addresses used by the previous version of the site.
    const openList = kind === 'index' || kind === 'work';
    if (PAGES.includes(kind)) {
      if (!document.body.dataset.screen) worlds.go(station);
      // Closing a popup returns to the same page, where focus and scroll position stay put.
      const arriving = document.body.dataset.page !== kind;
      showPage(kind);
      if (arriving) {
        document.getElementById(kind)!.scrollTop = 0;
        document.getElementById(kind)!.focus({ preventScroll: true });
      }
    } else {
      station = WORLDS.includes(kind) ? kind : 'home';
      showPage('');
      worlds.go(station);
      // If the control that was used has just left the screen, move to the new heading.
      const held = document.activeElement;
      if (moved && station !== 'home' && (!held || held === document.body || held.closest('.screen:not(.on), dialog:not([open])')))
        // After a moment, once the panel has become visible enough to take focus.
        setTimeout(() => $(`#${station} h1`).focus({ preventScroll: true }), 60);
    }
    under = location.hash || '#home';
    if (openList) $<HTMLButtonElement>('header [data-work]').click();
  }
  addEventListener('hashchange', () => { moved = true; fold(); route(); });
  document.body.classList.add('ready');
  worlds.start();
  route();

  // A phone visitor who lands on the front page is shown where they can go.
  if (matchMedia('(max-width: 700px)').matches && !location.hash) {
    const offer = setTimeout(() => { if (!moved && !document.querySelector('dialog[open]')) menu.open = true; }, 2000);
    menu.querySelector('summary')!.addEventListener('click', () => clearTimeout(offer));
  }
}
// If anything fails, fall back to the plain page.
start().catch(error => { console.error(error); document.documentElement.classList.remove('js'); });
