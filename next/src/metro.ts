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

  let current = 'home', dragging = false;
  const centre = (li: HTMLElement) => li.offsetLeft + li.offsetWidth / 2;
  const lis = () => [...ol.children] as HTMLElement[];
  function place() {
    const li = ol.querySelector<HTMLElement>(`[data-stop="${current}"]`);
    train.hidden = !li;
    if (!li) return;
    if (dragging) return;
    train.style.transform = `translateX(${centre(li)}px)`;
    track.scrollTo({ left: li.offsetLeft - track.clientWidth / 2 + li.offsetWidth / 2, behavior: 'smooth' });
  }
  addEventListener('resize', place);

  // Hold the train and slide it along the line; let go to get off at the nearest stop.
  let grab = 0, at = 0, near: HTMLElement | undefined;
  const track = ol.parentElement!;
  const pointer = (e: PointerEvent) => e.clientX - track.getBoundingClientRect().left + track.scrollLeft;
  train.addEventListener('pointerdown', e => {
    if (e.button) return;
    e.preventDefault();
    train.setPointerCapture(e.pointerId);
    dragging = true;
    at = new DOMMatrix(getComputedStyle(train).transform).m41;
    grab = pointer(e) - at;
    train.style.transform = `translateX(${at}px)`;
    train.classList.add('held');
  });
  train.addEventListener('pointermove', e => {
    if (!dragging) return;
    // On a narrow screen the line scrolls when the train is held near an edge.
    const edge = track.getBoundingClientRect();
    if (e.clientX > edge.right - 48) track.scrollLeft += 10;
    if (e.clientX < edge.left + 48) track.scrollLeft -= 10;
    const all = lis();
    at = Math.max(centre(all[0]), Math.min(centre(all[all.length - 1]), pointer(e) - grab));
    train.style.transform = `translateX(${at}px)`;
    near = all.reduce((a, b) => Math.abs(centre(b) - at) < Math.abs(centre(a) - at) ? b : a);
    for (const li of all) li.classList.toggle('near', li === near);
  });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    train.classList.remove('held');
    for (const li of lis()) li.classList.remove('near');
    if (near && near.dataset.stop !== current) location.hash = near.dataset.stop!;
    near = undefined;
    place();
  };
  train.addEventListener('pointerup', release);
  train.addEventListener('lostpointercapture', release);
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
