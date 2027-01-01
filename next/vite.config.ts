import fs from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

// Writes the whole catalogue into the page, for visitors whose JavaScript never runs.
function plain(): Plugin {
  const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  const link = (label: string, url: string) => `<a href="${esc(url)}">${esc(label)}</a>`;
  return {
    name: 'plain-list',
    transformIndexHtml(html) {
      const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`./public/${f}`, import.meta.url), 'utf8'));
      const work: { group: string; name: string; summary: string; links: [string, string][] }[] = read('work.json');
      const record: { milestones: string[][]; credentials: string[][] } = read('record.json');
      const groups = [...new Set(work.map(w => w.group))].map(g => `<h2>${esc(g)}</h2><ul>${work.filter(w => w.group === g).map(w =>
        `<li><b>${esc(w.name)}</b><p>${esc(w.summary)}</p><div class="links">${w.links.map(([l, u]) => link(l, u)).join('')}</div></li>`).join('')}</ul>`);
      const milestones = record.milestones.map(([value, title, context]) => `<li><b>${esc(value)} ${esc(title)}</b> · ${esc(context)}</li>`);
      const certificates = record.credentials.map(([title, issuer, date, image]) =>
        `<li>${link(title, `./assets/${image}.webp`)} · ${esc([issuer, date].filter(Boolean).join(' · '))}</li>`);
      return html.replace('<!--plain-->', `<div id="plain">${groups.join('')}<h2>Achievements</h2><ul>${milestones.join('')}</ul><h2>Certificates</h2><ul>${certificates.join('')}</ul></div>`);
    },
  };
}

export default defineConfig({ base: './', plugins: [plain()] });
