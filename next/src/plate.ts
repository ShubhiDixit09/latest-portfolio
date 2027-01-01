// B: plates from a mathematics book. Ink on cool white graph paper.
import '@fontsource/stix-two-text/400.css';
import '@fontsource/stix-two-text/400-italic.css';
import '@fontsource/stix-two-text/700.css';
import './base.css';
import './plate.css';
import { start } from './app';

start({
  additive: false,
  name: [[22, 40, 170], [22, 40, 170], [40, 70, 200], [214, 44, 108]],
  lamp: [226, 140, 0], nameSize: 3.1, lampSize: 2.8, lampAlpha: 0.75,
  road: '#a9b4d6', dark: '#1b2350', unknown: '#c3cbe2',
  base: '#6b76a8', chosen: '#d62c6c', glow: 0, pin: '#1628aa', plot: '#d62c6c',
});
