// A screenshot shown large. It steps through the rest of its station by button or swipe,
// and on an upright phone it turns sideways so a wide screen fills the glass.
import { $ } from './util';

export type Shot = { src: string; label: string; caption: string };

let shots: Shot[] = [], at = 0, ready = false;

function show(i: number) {
  const dialog = $<HTMLDialogElement>('#zoom'), img = dialog.querySelector('img')!;
  at = (i + shots.length) % shots.length;
  const s = shots[at];
  img.src = s.src; img.alt = s.caption;
  $('#zoom-label').textContent = `${s.label} · ${at + 1} of ${shots.length}`;
  $('#zoom-caption').textContent = s.caption;
  for (const n of [1, -1]) new Image().src = shots[(at + n + shots.length) % shots.length].src;
}

function wire() {
  if (ready) return;
  ready = true;
  const dialog = $<HTMLDialogElement>('#zoom');
  $('#zoom-prev').addEventListener('click', () => show(at - 1));
  $('#zoom-next').addEventListener('click', () => show(at + 1));
  $('#zoom-turn').addEventListener('click', () => dialog.classList.toggle('upright'));
  $('#zoom-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  let from: Touch | null = null;
  dialog.addEventListener('touchstart', e => { from = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  dialog.addEventListener('touchend', e => {
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from.clientX, dy = e.changedTouches[0].clientY - from.clientY;
    from = null;
    // A turned picture is read with the phone on its side, where "sideways" is up and down.
    const turned = !dialog.classList.contains('upright') && matchMedia('(max-width: 700px) and (orientation: portrait)').matches;
    const along = turned ? dy : dx, across = turned ? dx : dy;
    if (Math.abs(along) > 60 && Math.abs(along) > Math.abs(across) * 1.5) show(at + (along < 0 ? 1 : -1));
  }, { passive: true });
}

export function view(list: Shot[], index: number) {
  wire();
  shots = list;
  show(index);
  $<HTMLDialogElement>('#zoom').showModal();
}
