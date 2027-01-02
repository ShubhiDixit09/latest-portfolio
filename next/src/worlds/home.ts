// The front page is drawn by the page itself, so the points rest out of sight here.
// On a wide screen the taped screens can be picked up and moved about.
import { N, put, type World } from '../util';

export function home(): World {
  let top = 5;
  for (const pin of document.querySelectorAll<HTMLElement>('#home .pins li')) {
    let from: { x: number; y: number; dx: number; dy: number } | null = null, moved = false;
    pin.addEventListener('pointerdown', e => {
      // Touch stays for swiping the strip.
      if (e.pointerType !== 'mouse' || e.button || getComputedStyle(pin).position !== 'absolute') return;
      from = { x: e.clientX, y: e.clientY, dx: parseFloat(pin.style.getPropertyValue('--dx')) || 0, dy: parseFloat(pin.style.getPropertyValue('--dy')) || 0 };
      moved = false;
    });
    pin.addEventListener('pointermove', e => {
      if (!from) return;
      const x = e.clientX - from.x, y = e.clientY - from.y;
      if (!moved && Math.hypot(x, y) < 6) return;
      if (!moved) { pin.setPointerCapture(e.pointerId); pin.classList.add('held'); pin.style.zIndex = String(++top); }
      moved = true;
      pin.style.setProperty('--dx', `${from.dx + x}px`);
      pin.style.setProperty('--dy', `${from.dy + y}px`);
    });
    const drop = () => { from = null; pin.classList.remove('held'); };
    pin.addEventListener('pointerup', drop);
    pin.addEventListener('lostpointercapture', drop);
    // Letting go after a move is not a click.
    pin.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  }

  return {
    dirty: false,
    layout() {},
    enter() {},
    draw() {},
    frame(_now, _dt, out) {
      for (let i = 0; i < N; i++) put(out, i, innerWidth / 2, innerHeight / 2, [36, 72, 184], 0, 0);
    },
  };
}
