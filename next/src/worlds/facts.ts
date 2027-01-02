// A feature with no screen of its own, set out in the project's README terms.
import { el } from '../work';
import type { Slide } from './tour';

export const facts = (label: string, caption: string, rows: [string, string][]): Slide => ({
  label, caption,
  node: el('div', { class: 'facts' }, el('h3', {}, label), el('dl', {}, ...rows.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)]))),
});
export const s = (label: string, shot: string, caption: string): Slide => ({ label, shot, caption });
