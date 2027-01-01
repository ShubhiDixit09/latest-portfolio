// C: the site as a Delhi Metro line. Each stop is a project and owns a colour.
import '@fontsource-variable/anek-latin/wdth.css';
import './base.css';
import './line.css';
import { start } from './app';

start({
  additive: false,
  name: [[38, 16, 84]],
  lamp: [255, 214, 10], nameSize: 4.2, lampSize: 3, lampAlpha: 0.8,
  road: '#6d55b8', dark: '#12062e', unknown: '#55409c',
  base: '#c7b8ff', chosen: '#ffd60a', glow: 0, pin: '#e5296f',
});
