import '@fontsource-variable/bricolage-grotesque';
import './site.css';
import { engine } from './engine';
import { list } from './list';
import { metro, WORLDS } from './metro';
import { popup } from './popup';
import { work } from './work';
import { chiraag } from './worlds/chiraag';
import { home } from './worlds/home';
import { taal } from './worlds/taal';

async function start() {
  const items = await work;
  await document.fonts.load('800 100px "Bricolage Grotesque Variable"');
  await document.fonts.ready;

  list(items);
  const move = metro(items);
  const worlds = engine({ home: home(), taal: taal(), chiraag: chiraag() }, move);
  let station = 'home', inside = false, onPopup = false, moved = false;
  const project = popup(items, () => {
    // Opened from within the site: go back. Opened from a shared link: stay on the station.
    if (inside) history.back(); else location.hash = station;
  });

  function route() {
    const [kind, id] = location.hash.slice(1).split('/');
    if ((kind === 'project' || kind === 'competition') && project.has(id)) {
      if (!document.body.dataset.screen) worlds.go(station = WORLDS.includes(id) ? id : 'home');
      // Only a popup reached from a station can be closed by going back.
      if (!onPopup) inside = moved;
      onPopup = true;
      project.open(id);
    } else {
      onPopup = false;
      project.close();
      worlds.go(station = WORLDS.includes(kind) ? kind : 'home');
    }
  }
  // Registered after the worlds' own listeners would run, so they read the new screen here.
  addEventListener('hashchange', () => { moved = true; route(); dispatchEvent(new Event('stationchange')); });
  route();
  dispatchEvent(new Event('stationchange'));
  document.body.classList.add('ready');
  worlds.start();
}
start();
