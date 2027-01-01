// The metro line: the way between projects. Filled stations are worlds you can operate.
import { el, type Work } from './work';
import { $ } from './util';

// Flagship projects, in the order the site lists them.
export const STOPS = ['taal', 'dharti', 'muskmelon', 'chiraag', 'grove-vcr', 'jeevanmesh', 'chronosync'];
export const WORLDS = ['home', ...STOPS];

export function metro(items: Work[]) {
  const ol = $('#stations'), train = $('#train');
  const stops = [{ id: 'home', name: 'Start', href: '#home' }, ...STOPS.map(id => {
    const w = items.find(p => p.id === id)!;
    return { id, name: w.name, href: `#${id}` };
  }), { id: 'more', name: 'More', href: '#more' }];
  ol.append(...stops.map(s => el('li', { 'data-stop': s.id }, el('a', { href: s.href }, s.name))));

  let current = 'home';
  function place() {
    const li = ol.querySelector<HTMLElement>(`[data-stop="${current}"]`);
    train.hidden = !li;
    if (!li) return;
    train.style.transform = `translateX(${li.offsetLeft + li.offsetWidth / 2}px)`;
    const track = ol.parentElement!;
    track.scrollTo({ left: li.offsetLeft - track.clientWidth / 2 + li.offsetWidth / 2, behavior: 'smooth' });
  }
  addEventListener('resize', place);
  addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || document.body.dataset.page || e.target instanceof HTMLInputElement || e.altKey) return;
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const next = WORLDS[WORLDS.indexOf(current) + step];
    if (step && next) location.hash = next;
  });

  return (id: string) => {
    current = id;
    for (const li of ol.children) {
      const here = (li as HTMLElement).dataset.stop === id;
      const a = li.querySelector('a')!;
      if (here) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    place();
    document.fonts.ready.then(place);
  };
}
