// PramaanBot's own retrieval, running on this page over its own summaries.
import corpus from '../vendor/pramaan/legal_corpus.json';
import { LegalCorpusIndex, type CorpusEntry } from '../vendor/pramaan/rag';
import { tour } from './tour';
import { facts, s } from './facts';
import { el, outside } from '../work';

const SAMPLES = ['dukandar ne kharab phone ka paisa wapas nahi kiya', 'salary not paid by employer', 'police refused to file my FIR', 'cheque bounced'];

export function pramaanbot() {
  const index = new LegalCorpusIndex(corpus as CorpusEntry[]);
  const input = el('input', { type: 'search', 'aria-label': 'Describe the problem, in English or Hinglish', placeholder: 'Describe the problem, in English or Hinglish', value: SAMPLES[0] });
  const results = el('ol', { class: 'hits', 'aria-live': 'polite' });
  function search() {
    const found = index.search(input.value, { limit: 3 });
    results.replaceChildren(...(found.length ? found.map(c => el('li', {},
      el('p', { class: 'act' }, `${c.act} · ${c.section}`),
      el('h3', {}, c.title),
      el('p', {}, c.text),
      el('p', { class: 'rank' }, `${c.relevance}% relative rank `, c.source_url ? outside('Source', c.source_url) : '')))
      : [el('li', {}, 'Nothing matched. Try other words.')]));
  }
  input.addEventListener('input', search);
  const chips = el('div', { class: 'samples' }, ...SAMPLES.map(q => {
    const b = el('button', { type: 'button' }, q);
    b.addEventListener('click', () => { input.value = q; search(); });
    return b;
  }));
  search();
  return tour('pramaanbot', [10, 111, 122], [
    { label: 'Try the search', caption: 'The app’s retrieval code over its 33 plain-language summaries. Not legal advice.', node: el('div', { class: 'ask-box' }, input, chips, results) },
    s('Case vault', 'pramaanbot-vault', 'Case records are encrypted in your own browser.'),
    s('Research', 'pramaanbot-research', 'The same search inside the app, with source links.'),
    { label: 'Workspace', src: './assets/pramaanbot-dashboard.webp', caption: 'The case workspace.' },
    facts('Case and evidence', 'Facts are kept apart from guesses.', [
      ['Facts and gaps', 'Lists the issue, the facts from your account, and what is still missing.'],
      ['Evidence', 'Reads text from plain files and many PDFs.'],
      ['Drafts', 'Prepares documents from the case and cited material.'],
    ]),
    facts('Guides and portals', 'Where to go next.', [
      ['Action guides', 'Resumable checklists for a consumer complaint, an RTI request and a police complaint.'],
      ['Official portals', 'Nine, including NALSA, eCourts, e-Jagriti and cybercrime reporting.'],
    ]),
    facts('Safety checks', 'What goes in and what comes out is checked.', [
      ['Masking', 'Hides Aadhaar numbers, phone numbers and email addresses.'],
      ['Output checks', 'Rule-based checks on generated text.'],
      ['Sources', '33 plain-language summaries across 14 Acts. Not verbatim statutes.'],
    ]),
  ], undefined, 'Workspace');
}
