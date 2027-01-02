export type Work = {
  group: string; id: string; name: string; category?: string; kind?: string; title?: string; summary: string;
  build?: string; evidence?: string; stack?: string[]; links: [string, string][]; image?: string; tag?: string;
  highlights?: [string, string, string][]; related?: { number: number; title: string; url: string }[];
  notes?: {
    ask: string; fact: [string, string]; figure: string; steps: [string, string][];
    detail?: { heading: string; caption?: string; metrics?: [string, string][]; measures?: [string, number, number][] };
  };
};
export type Record_ = {
  milestones: [string, string, string, string][];
  // title, issuer, date, image, kind, status, badge image
  credentials: [string, string, string, string, string, string, string?][];
};
export const work: Promise<Work[]> = fetch('./work.json').then(r => r.json());
export const recordData: Promise<Record_> = fetch('./record.json').then(r => r.json());
export const pathOf = (w: Work) => `#${w.group === 'Kaggle Competitions' ? 'competition' : 'project'}/${w.id}`;

type Child = Node | string | null | undefined | false;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, ...children: Child[]) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) node.setAttribute(k, v);
  node.append(...children.filter((c): c is Node | string => !!c));
  return node;
}
export const outside = (label: string, url: string, cls = '') =>
  el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', class: cls }, label, el('span', { 'aria-hidden': 'true' }, ' ↗'));
