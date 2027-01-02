// Every competition, hackathon and contest on record, newest first.
// Sources: the certificates, data.js, records/ and the public knowledge repository.
// Only what was taken part in; dates are left vague where none was recorded.
import { el, pathOf, type Work } from './work';
import { $ } from './util';

type Kind = 'Hackathon' | 'Kaggle' | 'Challenge' | 'Maths and exams' | 'Open source';
type Event = { day?: string; name: string; kind: Kind; note: string; result?: string; ids?: string[]; cert?: string };

const TIMELINE: [string, Event[]][] = [
  ['December 2026', [
    { name: 'Seva First Innovation Challenge', kind: 'Challenge', note: 'Team ShriHariVansh’s entry: a what-if simulator for crowds in Old Delhi.', ids: ['taal'] },
    { day: '23 Dec', name: 'DHARTI pull requests merged upstream', kind: 'Open source', note: 'FastAPI and PostGIS, evidence handling, interface work and hardening.', result: 'Merged', ids: ['dharti'] },
  ]],
  ['November 2026', [
    { day: '26 Nov', name: 'Techfest ZeroCode, IIT Bombay', kind: 'Challenge', note: 'Took part in the zonal round and was invited to the wildcard.', result: 'Wildcard invite' },
    { day: '15 Nov', name: 'Agentware Hack', kind: 'Hackathon', note: 'A 72-hour build: Checkmate, with four guardrails and a hostile trap pack.' },
    { name: 'CASMI ’26', kind: 'Kaggle', note: 'Ranking molecules from their mass spectra.', ids: ['casmi'] },
    { name: 'Santa 2026 puzzle', kind: 'Kaggle', note: 'Puzzle solvers, checked by separate Python and C++ verifiers.', ids: ['santaelf'] },
  ]],
  ['October 2026', [
    { day: 'From 26 Oct', name: 'Gemma 4 Developer Agent', kind: 'Kaggle', note: 'How a coding agent’s budget changes what it can solve.', ids: ['gemma-agent'] },
    { day: 'Oct – Nov', name: 'Name That LLM', kind: 'Kaggle', note: 'Working out which model wrote a response.', ids: ['ntl', 'ntl-study'] },
    { day: '7 – 10 Oct', name: 'TinyFish BITCAMP, Track 1', kind: 'Hackathon', note: 'Kaagaz, a web-agent project.', ids: ['tinyfish'] },
  ]],
  ['September – October 2026', [
    { name: 'Smart India Hackathon 2026, DTU internal round', kind: 'Hackathon', note: 'Team ShriHariVansh, problem PS26016.', result: 'Qualified', ids: ['dharti'] },
    { name: 'VibeWright, NSUT Oblivion ’26', kind: 'Hackathon', note: 'Built MuskMelon; also worked on JeevanMesh at Oblivion.', result: '4th', ids: ['muskmelon', 'jeevanmesh'], cert: 'viberight' },
  ]],
  ['September 2026', [
    { day: '19 Sep', name: 'Innov8 4.0, Eightfold.ai × ARIES IIT Delhi', kind: 'Hackathon', note: 'Took part in the preliminary round.' },
    { day: '17 – 18 Sep', name: 'Bharat Builds: First Commit, WeMakeDevs', kind: 'Hackathon', note: 'Took part in the build.' },
    { day: '16 – 17 Sep', name: 'Code Cubicle 6.0', kind: 'Hackathon', note: 'Went on to the online round with PramaanBot.', result: 'Shortlisted', ids: ['pramaanbot'] },
    { day: '13 Sep', name: 'ONEHACK, Hackers Cult × NSUT', kind: 'Hackathon', note: 'Took part.', cert: 'invictus_dtu' },
  ]],
  ['August 2026', [
    { day: '9 Aug', name: 'Adobe University Hackathon', kind: 'Hackathon', note: 'Took part.', cert: 'adobe' },
    { day: '8 Aug', name: 'Women Who Master, Logitech × Aspire For Her', kind: 'Hackathon', note: 'Reached the zonal round in Noida with Oon Nirnay.', result: 'Zonal round', ids: ['oon-nirnay'], cert: 'logitech_excellence' },
    { name: 'AIMS DTU recruitment task', kind: 'Challenge', note: 'Visual commonsense reasoning: answer a question about a picture and say why.', ids: ['grove-vcr'] },
    { day: '30 Aug', name: 'DTU Times developer task', kind: 'Challenge', note: 'Built SIGNALMESH for the recruitment round.', result: 'Selected', ids: ['signalmesh', 'times-ag'] },
  ]],
  ['July 2026', [
    { day: '8 Jul', name: 'Qualcomm Snapdragon Multiverse', kind: 'Hackathon', note: 'Sent in an idea, which grew into SkillForge.', ids: ['skillforge'] },
    { day: '7 – 11 Jul', name: 'AIMS DTU Build with Gemma', kind: 'Hackathon', note: 'A local-first legal assistant in Track 2.', ids: ['nyayabot'] },
  ]],
  ['2026, month not recorded', [
    { name: 'Guessapalooza, IEEE DTU Invictus ’26', kind: 'Challenge', note: 'Team Boogy Boogy.', result: '1st', cert: 'invictus_winner' },
    { name: 'CodeBuild 1.0, CoBuild', kind: 'Hackathon', note: 'Selected among the teams.', result: 'Top 35', cert: 'cobuild' },
    { name: 'Vihaan X, IEEE DTU', kind: 'Hackathon', note: 'Software track, team me vs me.', cert: 'drive-vihaan' },
    { name: 'InfraShift Hackathon, Infrasity', kind: 'Hackathon', note: 'Team me vs me.', cert: 'drive-infrashift' },
    { name: 'Neural Nash, IGTS × OpenAI Student Collective DTU', kind: 'Challenge', note: 'A game-theory game, ME VS ME.', ids: ['mirror-duel'] },
    { name: 'Flipkart GRID', kind: 'Challenge', note: 'An early learning experience.' },
    { name: 'Kaggle Marathon', kind: 'Kaggle', note: 'An early learning experience.' },
  ]],
  ['Before college', [
    { name: 'State mental mathematics competition', kind: 'Maths and exams', note: 'State level.', result: '2nd' },
    { name: 'Delhi State Scholarship Examination (MVPP)', kind: 'Maths and exams', note: 'Scholarship rank.', result: '12th' },
    { name: 'JEE Main', kind: 'Maths and exams', note: 'Qualified JEE Advanced.', result: '99.08 percentile' },
    { name: 'SOF Olympiads and IOQM', kind: 'Maths and exams', note: 'Olympiad mathematics and science from school.' },
  ]],
];

export function timeline(items: Work[]) {
  const list = $('#events'), chips = $('#event-filters');
  const all = TIMELINE.flatMap(([, events]) => events);
  const kinds = ['All', ...new Set(all.map(e => e.kind))];
  const seen = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); }
  });

  const row = (e: Event) => {
    const links = (e.ids ?? []).map(id => items.find(w => w.id === id)).filter((w): w is Work => !!w)
      .map(w => el('a', { href: pathOf(w) }, w.name));
    if (e.cert) links.push(el('a', { href: `#certificate/${e.cert}`, class: 'proof' }, 'Certificate'));
    const li = el('li', { 'data-kind': e.kind },
      el('p', { class: 'when' }, [e.day, e.kind].filter(Boolean).join(' · ')),
      el('h3', {}, e.name),
      e.result ? el('p', { class: 'won' }, e.result) : '',
      el('p', {}, e.note),
      links.length ? el('div', { class: 'made' }, ...links) : '');
    seen.observe(li);
    return li;
  };
  const groups = TIMELINE.map(([month, events]) =>
    el('section', {}, el('h2', {}, month), el('ol', {}, ...events.map(row))));
  list.append(...groups);

  const show = (kind: string) => {
    for (const li of list.querySelectorAll('li')) li.hidden = kind !== 'All' && li.dataset.kind !== kind;
    for (const g of groups) g.hidden = [...g.querySelectorAll('li')].every(li => li.hidden);
    for (const b of chips.children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.kind === kind));
  };
  chips.append(...kinds.map(kind => {
    const count = kind === 'All' ? all.length : all.filter(e => e.kind === kind).length;
    const b = el('button', { type: 'button', 'data-kind': kind }, kind, el('b', {}, String(count)));
    b.addEventListener('click', () => show(kind));
    return b;
  }));
  show('All');
}
