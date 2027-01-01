// The metro line: the way between projects. Filled stations are worlds you can operate.
import { el, pathOf, type Work } from './work';
import { $ } from './util';

// Flagship projects, in the order the site lists them.
const STOPS = ['taal', 'dharti', 'muskmelon', 'chiraag', 'grove-vcr', 'jeevanmesh', 'chronosync'];
export const WORLDS = ['home', 'taal', 'chiraag'];

export function metro(items: Work[]) {
  const ol = $('#stations'), train = $('#train');
  const stops = [{ id: 'home', name: 'Start', href: '#home' }, ...STOPS.map(id => {
    const w = items.find(p => p.id === id)!;
    return { id, name: w.name, href: WORLDS.includes(id) ? `#${id}` : pathOf(w) };
  })];
  ol.append(...stops.map(s => el('li', { 'data-stop': s.id, class: WORLDS.includes(s.id) ? 'world' : '' }, el('a', { href: s.href }, s.name))));

  let current = 'home';
  function place() {
    const li = ol.querySelector<HTMLElement>(`[data-stop="${current}"]`)!;
    train.style.transform = `translateX(${li.offsetLeft + li.offsetWidth / 2}px)`;
    const track = ol.parentElement!;
    track.scrollTo({ left: li.offsetLeft - track.clientWidth / 2 + li.offsetWidth / 2, behavior: 'smooth' });
  }
  addEventListener('resize', place);
  addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.target instanceof HTMLInputElement || e.altKey) return;
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const next = WORLDS[WORLDS.indexOf(current) + step];
    if (step && next) location.hash = next;
  });

  return (id: string) => {
    current = id;
    for (const li of ol.children) {
      const here = (li as HTMLElement).dataset.stop === id;
      li.querySelector('a')!.toggleAttribute('aria-current', here);
    }
    place();
    document.fonts.ready.then(place);
  };
}
