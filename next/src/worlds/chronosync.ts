// A week of classes, drawn with the points. Break it, and the project's solver repairs it.
import type { Ask, Lesson, Reply } from './chronosync.worker';
import { tour } from './tour';
import { s } from './facts';
import { $, N, boxOf, font, put, rng, still, type Rgb, type World } from '../util';

const COLOURS: Record<string, Rgb> = { blue: [46, 104, 208], amber: [204, 124, 0], sage: [34, 138, 74], violet: [112, 72, 204], sand: [150, 112, 56], rose: [196, 58, 104] };
const CLASH: Rgb = [255, 70, 90];

// The station opens on the live solver. The rest of the tabs are the app's own screens.
export const chronosync = () => tour('chronosync', [123, 30, 58], [
  { label: 'Try the solver', caption: 'The app’s own solver on its sample week. Tap a class, then another time.', demo: true },
  s('Timetable', 'chronosync-week', 'The week by class, teacher or room, with clashes, preference fit and room use.'),
  s('Move and lock', 'chronosync-move', 'Move a period, lock it, or ask for clash-free slots.'),
  s('Feasibility check', 'chronosync-feasibility', 'Checks there are enough rooms, slots and teachers before solving.'),
  s('Rules', 'chronosync-rules', 'Hard rules that are never broken, and soft ones you can weigh.'),
  s('Solver settings', 'chronosync-settings', 'Population, generations, tabu moves and the seed.'),
  s('Week and periods', 'chronosync-periods', 'Teaching days, periods and breaks.'),
  s('Teachers', 'chronosync-teachers', 'Preferred hours, blocked hours and weekly load.'),
  s('Subjects', 'chronosync-subjects', 'Periods, class sections and assigned teachers, with CSV import.'),
  s('Templates', 'chronosync-templates', 'Start from a department, a school or a blank week.'),
  s('Exports', 'chronosync-export', 'Excel grids, a period list, a calendar file, PDF or the whole workspace.'),
], solver());

function solver(): World {
  const worker = new Worker(new URL('./chronosync.worker.ts', import.meta.url), { type: 'module' });
  const rand = rng(13), jx = Float32Array.from({ length: N }, rand), jy = Float32Array.from({ length: N }, rand);
  let lessons: Lesson[] = [], days: string[] = [], slots: string[] = [], box = { x: 0, y: 0, w: 1, h: 1 };
  let rects: { x: number; y: number; w: number; h: number }[] = [], clashing = new Set<number>(), picked = -1, timer = 0;
  const button = $<HTMLButtonElement>('#c-clash'), status = $('#c-status');
  const send = (ask: Ask) => worker.postMessage(ask);
  const head = 22, side = 44;
  const cell = () => ({ w: (box.w - side) / Math.max(1, days.length), h: (box.h - head) / Math.max(1, slots.length) });

  function arrange() {
    const { w, h } = cell(), used = new Map<string, number>(), most = new Map<string, number>();
    const keys = lessons.map(l => (l.place ? Array.from({ length: l.length }, (_, k) => `${l.place![0]}:${l.place![1] + k}`) : []));
    keys.flat().forEach(k => most.set(k, (most.get(k) ?? 0) + 1));
    const lanes = Math.max(3, ...most.values());
    rects = lessons.map((l, i) => {
      if (!l.place) return { x: box.x, y: box.y, w: 0, h: 0 };
      const lane = Math.max(...keys[i].map(k => used.get(k) ?? 0));
      keys[i].forEach(k => used.set(k, lane + 1));
      const lw = (w - 6) / lanes;
      return { x: box.x + side + l.place[0] * w + 3 + lane * lw, y: box.y + head + l.place[1] * h + 2, w: lw - 2, h: h * l.length - 4 };
    });
    world.dirty = true;
  }

  // Two classes that share a room or a section at the same time.
  function findClashes() {
    clashing = new Set();
    lessons.forEach((a, i) => lessons.forEach((b, k) => {
      if (k <= i || !a.place || !b.place || a.place[0] !== b.place[0]) return;
      const overlap = a.place[1] < b.place[1] + b.length && b.place[1] < a.place[1] + a.length;
      if (overlap && (a.place[2] === b.place[2] || a.group === b.group)) { clashing.add(i); clashing.add(k); }
    }));
  }

  let before: Lesson['place'][] = [];
  worker.onmessage = (e: MessageEvent<Reply>) => {
    const r = e.data;
    ({ lessons, days, slots } = r);
    findClashes(); arrange();
    $('#c-hard').textContent = String(r.hard);
    $('#c-count').textContent = String(lessons.filter(l => l.place).length);
    button.disabled = false;
    if (r.kind === 'built') status.textContent = `The solver built this week in ${Math.round(r.ms)} ms.`;
    else if (r.kind === 'checked') {
      status.textContent = r.hard ? 'Clash. The solver is repairing it…' : 'No rule broken.';
      if (r.hard) { button.disabled = true; timer = window.setTimeout(() => send({ kind: 'repair', places: lessons.map(l => l.place) }), still ? 0 : 1500); }
    } else {
      const moved = lessons.filter((l, i) => String(l.place) !== String(before[i])).length;
      status.textContent = `Repaired in ${Math.max(1, Math.round(r.ms))} ms. ${moved} ${moved === 1 ? 'class differs' : 'classes differ'} from before the clash.`;
    }
  };

  function move(i: number, day: number, slot: number, room: number) {
    clearTimeout(timer);
    before = lessons.map(l => l.place);
    const places = lessons.map(l => l.place);
    places[i] = [day, slot, room];
    send({ kind: 'check', places });
  }
  button.addEventListener('click', () => {
    const placed = lessons.map((l, i) => i).filter(i => lessons[i].place && lessons[i].length === 1);
    const a = placed[Math.floor(Math.random() * placed.length)];
    const others = placed.filter(i => String(lessons[i].place) !== String(lessons[a].place));
    const b = others[Math.floor(Math.random() * others.length)];
    const [d, s, r] = lessons[b].place!;
    picked = -1; button.disabled = true;
    move(a, d, s, r);
  });
  // Tap a class, then tap another time to move it there.
  $('#map').addEventListener('click', ev => {
    if (document.body.dataset.screen !== 'chronosync' || $('#chronosync').dataset.mode !== 'demo' || !lessons.length || button.disabled) return;
    const { clientX: x, clientY: y } = ev as MouseEvent, { w, h } = cell();
    const hit = rects.findIndex(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    const day = Math.floor((x - box.x - side) / w), slot = Math.floor((y - box.y - head) / h);
    if (picked < 0 || hit === picked) {
      picked = hit === picked ? -1 : hit;
      status.textContent = picked < 0 ? 'Tap a class to pick it up.' : `${lessons[picked].name} (${lessons[picked].group}) picked up. Tap another time.`;
    } else if (day >= 0 && day < days.length && slot >= 0 && slot + lessons[picked].length <= slots.length) {
      const room = hit >= 0 ? lessons[hit].place![2] : lessons[picked].place![2];
      move(picked, day, slot, room); picked = -1;
    }
    world.dirty = true;
  });
  send({ kind: 'build' });

  const world: World = {
    dirty: true,
    layout() { box = boxOf('#chronosync .tour-view'); if (lessons.length) arrange(); },
    enter() { world.layout(); world.dirty = true; },
    frame(now, _dt, out) {
      const per = lessons.length ? Math.floor(N / lessons.length) : N;
      for (let i = 0; i < N; i++) {
        const k = Math.min(lessons.length - 1, Math.floor(i / per)), r = rects[k];
        if (!r) { put(out, i, box.x + jx[i] * box.w, box.y + jy[i] * box.h, COLOURS.violet, 0.35, 2.4); continue; }
        const bad = clashing.has(k), shake = bad && !still ? Math.sin(now / 40 + k) * 2 : 0;
        put(out, i, r.x + jx[i] * r.w + shake, r.y + jy[i] * r.h, bad ? CLASH : COLOURS[lessons[k].color], 0.9, 2.6);
      }
      if (clashing.size) world.dirty = true;
    },
    draw(ctx) {
      const { w, h } = cell();
      font(ctx, 12); ctx.fillStyle = '#50547d'; ctx.strokeStyle = 'rgba(150,146,214,.25)'; ctx.lineWidth = 1;
      ctx.textAlign = 'center';
      days.forEach((d, i) => ctx.fillText(d.slice(0, 3), box.x + side + i * w + w / 2, box.y + 12));
      ctx.textAlign = 'left';
      slots.forEach((s, i) => {
        const y = box.y + head + i * h;
        ctx.fillText(s, box.x, y + h / 2 + 4);
        for (let d = 0; d < days.length; d++) ctx.strokeRect(box.x + side + d * w + 1, y, w - 2, h);
      });
      if (picked >= 0) { const r = rects[picked]; ctx.strokeStyle = '#181b42'; ctx.lineWidth = 3; ctx.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); }
    },
  };
  return world;
}
