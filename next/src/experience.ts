// Roles as listed on the LinkedIn profile, read on 2 January 2027. Current ones first.
import { el } from './work';
import { $ } from './util';

type Role = { role: string; org: string; from: string; to?: string; mode?: string; skills?: string; links?: [string, string][] };

const ROLES: Role[] = [
  { role: 'AI Product Intern', org: 'Oxyzen', from: 'Nov 2026', mode: 'Part-time · Hybrid' },
  { role: 'Developing', org: 'Ghar Tak', from: 'Oct 2026', mode: 'Part-time', links: [['See Ghar Tak', '#ghartak']] },
  { role: 'Tech and PR Team Member', org: 'AWS Cloud Club DTU', from: 'Oct 2026', mode: 'Hybrid' },
  { role: 'Developer', org: 'DTU Times', from: 'Sep 2026', skills: 'Node.js, React.js', links: [['Portal work', '#project/times-ag'], ['Recruitment task', '#project/signalmesh']] },
  { role: 'Growth', org: 'Geek Room', from: 'Sep 2026', mode: 'Part-time · Hybrid' },
  { role: 'Forward Learner', org: 'McKinsey & Company', from: 'Sep 2026', mode: 'Remote', links: [['Certificate', '#certificate/drive-forward']] },
  { role: 'Intern', org: 'Coding Blocks School of Technology', from: 'May 2026', to: 'Jul 2026', mode: 'Internship', skills: 'Agentic AI development, retrieval-augmented generation', links: [['DSA certificate', '#certificate/cb_dsa'], ['Web development certificate', '#certificate/cb_mern']] },
  { role: 'Member', org: 'National Service Scheme, DTU', from: 'Jan 2026', to: 'Nov 2026', mode: 'Part-time · On-site' },
];

export function experience() {
  const card = (r: Role) => el('li', r.to ? {} : { class: 'now' },
    el('p', { class: 'when' }, `${r.from} – ${r.to ?? 'Present'}`),
    el('h2', {}, r.role),
    el('p', { class: 'org' }, r.org),
    el('p', { class: 'mode' }, [r.mode, r.skills].filter(Boolean).join(' · ')),
    r.links ? el('div', { class: 'made' }, ...r.links.map(([label, href]) => el('a', { href }, label))) : '');
  $('#roles').append(...ROLES.map(card));
}
