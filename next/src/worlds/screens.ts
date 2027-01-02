// The stations that show their own screens. Each caption says only what the screen shows.
import { dharti as parcels } from './dharti';
import { tour, type Slide } from './tour';
import { $ } from '../util';

const s = (label: string, shot: string, caption: string): Slide => ({ label, shot, caption });

export const dharti = () => tour('dharti', [20, 115, 74], [
  s('GIS map', 'dharti-map', 'A cadastral map of the corridor, parcel by parcel, with a court stay marked on one.'),
  s('Money flow', 'dharti-money', 'Where the sanctioned money went, and the part stuck in escrow. Demo data.'),
  s('Award calculator', 'dharti-award', 'A parcel’s compensation worked out under the RFCTLARR schedule.'),
  s('Corridors', 'dharti-strip', 'Project search and live tracking along a corridor.'),
  s('Monitoring', 'dharti-roles', 'The monitoring dashboard, seen here in the NHAI project director’s role.'),
  s('Decision support', 'dharti-ask', 'What is blocking readiness, and the statutory diagnosis behind it.'),
  s('Farmer bot', 'dharti-kisan', 'A WhatsApp-style assistant for landowners.'),
  { label: 'Break the road ▸', caption: 'Untick a paper and watch the buildable road stop there.', demo: true },
], parcels());

export const muskmelon = () => tour('muskmelon', [79, 112, 0], [
  s('Sign in', 'muskmelon-enter', 'The door to a version-controlled knowledge twin of Elon Musk.'),
  s('Now Mode', 'muskmelon-now', 'Ask in the room, by typing or by voice.'),
  s('Time Lens', 'muskmelon-lens', 'Answer as of a date in the past.'),
  s('Belief Diff', 'muskmelon-diff', 'Compare a position at two points in time.'),
  s('Answer Receipt', 'muskmelon-receipt', 'Each answer shows how grounded it is. The figure is an estimate.'),
  s('Settings & memory', 'muskmelon-settings', 'Voice, session counts and clearing past conversations.'),
]);

// The night route, drawn. Each label opens the screen that deals with it.
const HOME = `<svg viewBox="0 0 640 400" role="img" aria-label="A night route home with lamps, and the things Ghar Tak checks along it">
  <rect width="640" height="400" fill="#141a3c"/>
  <g stroke="#2b3368" stroke-width="10" fill="none" stroke-linecap="round"><path d="M-10 90H650M-10 300H650M120 -10V410M300 -10V410M500 -10V410"/></g>
  <path class="alt" d="M70 330H120V90H500V80H560" fill="none" stroke="#7d86c4" stroke-width="4" stroke-dasharray="3 10" stroke-linecap="round"/>
  <path id="way" d="M70 330H300V200H500V80H560" fill="none" stroke="#f3a21b" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>
  <g class="lamps" fill="#ffd56b"><circle cx="120" cy="330" r="6"/><circle cx="180" cy="330" r="6"/><circle cx="240" cy="330" r="6"/><circle cx="300" cy="270" r="6"/><circle cx="340" cy="200" r="6"/><circle cx="420" cy="200" r="6"/><circle cx="500" cy="150" r="6"/></g>
  <circle cx="70" cy="330" r="12" fill="#fff"/><text x="70" y="366" fill="#fff" text-anchor="middle">Office</text>
  <path d="M560 58l24 20h-7v22h-34V78h-7z" fill="#ffd56b"/><text x="560" y="126" fill="#fff" text-anchor="middle">घर</text>
  <circle r="9" fill="#fff" stroke="#f3a21b" stroke-width="4"><animateMotion dur="7s" repeatCount="indefinite"><mpath href="#way"/></animateMotion></circle>
</svg>`;

export function ghartak() {
  const art = document.createElement('div');
  art.className = 'route-art';
  art.innerHTML = HOME;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) art.querySelector('animateMotion')!.parentElement!.remove();
  const chips = document.createElement('div');
  chips.className = 'route-chips';
  for (const [label, screen] of [['Street light', 2], ['Rush', 2], ['CCTV', 1], ['Open shops', 2], ['Police & hospitals', 4], ['Best time to leave', 3]] as const) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', () => ($('#ghartak .tour-tabs').children[screen] as HTMLElement).click());
    chips.append(b);
  }
  art.append(chips);
  return tour('ghartak', [178, 94, 0], [
    { label: 'The way home', caption: 'What gets checked for the hour you will be walking. Drawn, not a real map.', node: art },
    s('Four ways', 'ghartak-routes', 'A real search on the live app, Rajiv Chowk to Karol Bagh, with a night score for each route.'),
    s('One route', 'ghartak-route', 'Places open, the longest empty stretch and lighting along one of them.'),
    s('Best time', 'ghartak-time', 'The night score again for each half hour you might leave.'),
    s('Help nearby', 'ghartak-help', 'Police and medical help along the route.'),
  ]);
}
