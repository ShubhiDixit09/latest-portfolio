// A: Delhi after dark, seen from above. Sodium lamps and white LEDs on a deep indigo sky.
import '@fontsource-variable/bricolage-grotesque';
import './base.css';
import './night.css';
import { start } from './app';

start({
  additive: true,
  name: [[255, 178, 74], [255, 196, 110], [255, 166, 60], [186, 214, 255]],
  lamp: [255, 190, 92], nameSize: 3.6, lampSize: 3.4, lampAlpha: 0.7,
  road: '#4a4d9a', dark: '#0b0820', unknown: '#37387a',
  base: '#8f8cc4', chosen: '#ffd27a', glow: 18, pin: '#ff5d7d',
});
