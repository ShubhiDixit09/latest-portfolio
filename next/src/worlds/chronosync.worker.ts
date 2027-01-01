// Runs ChronoSync's own scheduler off the main thread.
import { DEFAULT_CONFIG, DEFAULT_CONSTRAINTS, DEFAULT_COURSES, DEFAULT_DAYS, DEFAULT_FACULTY, DEFAULT_ROOMS, DEFAULT_SLOTS } from '../vendor/chronosync/initialData';
import { ClientScheduler, type Chromosome } from '../vendor/chronosync/optimizer';

const input = {
  institution: 'Sample', term: 'Sample', days: DEFAULT_DAYS, slots: DEFAULT_SLOTS, rooms: DEFAULT_ROOMS,
  faculty: DEFAULT_FACULTY, courses: DEFAULT_COURSES, constraints: DEFAULT_CONSTRAINTS, config: DEFAULT_CONFIG,
};
const scheduler = new ClientScheduler(input);
// One gene per weekly session, in the scheduler's own order.
const ids = DEFAULT_COURSES.flatMap(c => Array.from({ length: c.weekly_sessions }, (_, n) => ({ id: `${c.id}-${n + 1}`, course: c })));

export type Lesson = { id: string; name: string; group: string; color: string; length: number; place: [number, number, number] | null };
export type Reply = { lessons: Lesson[]; days: string[]; slots: string[]; hard: number; soft: number; ms: number; kind: 'built' | 'checked' | 'repaired' };
export type Ask = { kind: 'build' } | { kind: 'check' | 'repair'; places: Lesson['place'][] };

function reply(kind: Reply['kind'], places: Lesson['place'][], began: number) {
  const sessions = places.flatMap((p, i) => {
    if (!p) return [];
    const { id, course } = ids[i], slot = DEFAULT_SLOTS[p[1]], room = DEFAULT_ROOMS[p[2]];
    return [{ session_id: id, course_id: course.id, course_name: course.name, faculty_id: course.faculty_id, faculty_name: '', group_id: course.group_id,
      day: DEFAULT_DAYS[p[0]], slot_id: slot.id, slot_label: slot.label, room_id: room.id, room_name: room.name, duration_slots: course.duration_slots, color: course.color }];
  });
  const [hard, soft] = scheduler.evaluate(sessions);
  const message: Reply = {
    kind, hard, soft, ms: performance.now() - began, days: DEFAULT_DAYS, slots: DEFAULT_SLOTS.map(s => s.id),
    lessons: places.map((place, i) => ({ id: ids[i].id, name: ids[i].course.name, group: ids[i].course.group_id, color: ids[i].course.color, length: ids[i].course.duration_slots, place })),
  };
  postMessage(message);
}

addEventListener('message', (e: MessageEvent<Ask>) => {
  const began = performance.now(), ask = e.data;
  if (ask.kind === 'build') {
    const result = scheduler.run();
    reply('built', ids.map(({ id }) => {
      const s = result.sessions.find(x => x.session_id === id);
      return s ? [DEFAULT_DAYS.indexOf(s.day), DEFAULT_SLOTS.findIndex(x => x.id === s.slot_id), DEFAULT_ROOMS.findIndex(x => x.id === s.room_id)] : null;
    }), began);
  } else if (ask.kind === 'check') reply('checked', ask.places, began);
  else reply('repaired', scheduler.repair(ask.places as Chromosome), began);
});
