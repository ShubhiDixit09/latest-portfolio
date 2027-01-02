// The stations that show their own screens. Each caption says only what the screen shows.
import { dharti as parcels } from './dharti';
import { tour, type Slide } from './tour';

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

export const ghartak = () => tour('ghartak', [178, 94, 0], [
  s('Four ways', 'ghartak-routes', 'A real search on the live app, Rajiv Chowk to Karol Bagh, with a night score for each route.'),
  s('One route', 'ghartak-route', 'Places open, the longest empty stretch and lighting along one of them.'),
  s('Best time', 'ghartak-time', 'The night score again for each half hour you might leave.'),
  s('Help nearby', 'ghartak-help', 'Police and medical help along the route.'),
  s('Map layers', 'ghartak-layers', 'Choose what the map shows: open places, police, hospitals, metro and cameras.'),
]);
