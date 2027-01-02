// The metro line: the way between projects. Filled stations are worlds you can operate.
import { el, type Work } from './work';
import { $ } from './util';

// Flagship projects, in the order the site lists them.
export const STOPS = ['taal', 'dharti', 'ghartak', 'muskmelon', 'chiraag', 'grove-vcr', 'chronosync', 'pramaanbot'];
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

  // Scrolling or swiping anywhere that has nothing left to scroll moves along the line.
  const ride = (step: number) => {
    const next = WORLDS[WORLDS.indexOf(current) + step];
    if (next) location.hash = next;
  };
  const busy = () => !!document.querySelector('dialog[open]') || !!document.body.dataset.page;
  function scrolls(target: EventTarget | null, dx: number, dy: number) {
    for (let n = target as Element | null; n && n !== document.body; n = n.parentElement) {
      const style = getComputedStyle(n);
      if (/auto|scroll/.test(style.overflowY) && (dy > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 2 : dy < 0 && n.scrollTop > 0)) return true;
      if (/auto|scroll/.test(style.overflowX) && (dx > 0 ? n.scrollLeft + n.clientWidth < n.scrollWidth - 2 : dx < 0 && n.scrollLeft > 0)) return true;
    }
    return false;
  }
  let sum = 0, quiet = 0, last = 0;
  addEventListener('wheel', e => {
    if (busy() || e.ctrlKey) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (!track.contains(e.target as Node) && scrolls(e.target, e.deltaX, e.deltaY)) { quiet = e.timeStamp + 400; return; }
    if (e.timeStamp - last > 250) sum = 0;
    last = e.timeStamp;
    // One step for each gesture, so a trackpad's long tail does not skip stations.
    if (e.timeStamp < quiet) { quiet = Math.max(quiet, e.timeStamp + 160); return; }
    sum += e.deltaMode === 1 ? d * 32 : d;
    if (Math.abs(sum) > 60) { ride(Math.sign(sum)); sum = 0; quiet = e.timeStamp + 800; }
  }, { passive: true });
  let from: Touch | null = null;
  addEventListener('touchstart', e => {
    const t = e.target as Element;
    from = e.touches.length === 1 && !t.closest('input, #line, #mapbox, .tour-tabs, .pins') ? e.touches[0] : null;
  }, { passive: true });
  addEventListener('touchend', e => {
    if (!from || busy()) return;
    const end = e.changedTouches[0], dx = end.clientX - from.clientX, dy = end.clientY - from.clientY;
    from = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8 && !scrolls(e.target, -dx, 0)) ride(dx < 0 ? 1 : -1);
  }, { passive: true });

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
