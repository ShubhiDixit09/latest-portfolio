// Copied from github.com/ShubhiDixit09/ChronoSync-updated (app/lib/optimizer.ts). MIT licence in that repository.
import type {
  AuditIssue,
  ConstraintSetting,
  Course,
  Faculty,
  GenerationProgress,
  LockedPlacement,
  OptimizerConfig,
  Room,
  ScheduleAudit,
  ScheduledSession,
  ScheduleResponse,
  ScorePair,
  TimeSlot,
  UnassignedSession,
  ValidationResult,
} from "./types";

/**
 * ChronoSync scheduling engine (browser).
 *
 * Representation: one gene per required teaching session, holding
 * [dayIndex, startSlotIndex, roomIndex] or null (unassigned).
 *
 * Pipeline:
 *   1. Domain pre-computation — every placement that satisfies room type,
 *      capacity, teacher unavailability (for every hour of the session),
 *      day length and break boundaries.
 *   2. Most-constrained-first greedy seeding.
 *   3. Genetic algorithm: tournament selection, section-preserving crossover,
 *      adaptive mutation, elitism.
 *   4. Repair operator after every crossover / mutation, which also enforces
 *      the teacher's daily load limit.
 *   5. Tabu search on the best individual.
 *
 * Fitness is lexicographic: (hard violations, weighted soft penalty).
 */

export type Placement = [number, number, number];
export type Chromosome = Array<Placement | null>;

export type SchedulerInput = {
  institution: string;
  term: string;
  days: string[];
  slots: TimeSlot[];
  rooms: Room[];
  faculty: Faculty[];
  courses: Course[];
  constraints: ConstraintSetting[];
  config: OptimizerConfig;
  locked?: Record<string, LockedPlacement>;
};

type InternalSession = {
  id: string;
  courseIndex: number;
  locked: Placement | null;
};

type Weights = {
  preference: number;
  gaps: number;
  balance: number;
  stability: number;
  spread: number;
};

const MAX_CACHE = 60_000;

/** Mulberry32 — small, fast, seedable PRNG so runs are reproducible. */
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isBetter(a: ScorePair, b: ScorePair): boolean {
  if (a[0] !== b[0]) return a[0] < b[0];
  return a[1] < b[1] - 1e-9;
}

function compareScores(a: ScorePair, b: ScorePair): number {
  if (a[0] !== b[0]) return a[0] - b[0];
  return a[1] - b[1];
}

export function normalizeFeatures(features?: string[]): string[] {
  if (!features || features.length === 0) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of features) {
    const clean = raw.trim().toLowerCase();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

export function missingFeatures(course: { required_features?: string[] }, room: { features?: string[] }): string[] {
  const required = normalizeFeatures(course.required_features);
  if (required.length === 0) return [];
  const available = new Set(normalizeFeatures(room.features));
  return required.filter((f) => !available.has(f));
}

export function allGroupsOf(item: { group_id: string; extra_groups?: string[] }): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [item.group_id, ...(item.extra_groups ?? [])]) {
    const clean = raw.trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

/** True when a session of `duration` starting at `start` stays inside the day and does not cross a break. */
export function spanIsContiguous(slots: TimeSlot[], start: number, duration: number): boolean {
  if (start < 0 || start + duration > slots.length) return false;
  for (let k = start + 1; k < start + duration; k++) {
    if (slots[k].break_before) return false;
  }
  return true;
}

export function constraintWeights(constraints: ConstraintSetting[]): Weights {
  const w = (id: string, fallback: number) => {
    const c = constraints.find((item) => item.id === id);
    if (!c) return fallback / 100;
    return c.enabled ? c.weight / 100 : 0;
  };
  return {
    preference: w("faculty-preferences", 80),
    gaps: w("student-gaps", 65),
    balance: w("balance-week", 58),
    stability: w("room-stability", 30),
    spread: w("spread-course", 70),
  };
}

class Occupancy {
  // resource-time keys → number of sessions using them
  cells = new Map<string, number>();
  // faculty|day → teaching hours
  load = new Map<string, number>();
  // course|day → sessions
  courseDay = new Map<string, number>();
  // group|day → hours
  groupDay = new Map<string, number>();
  // group|room → sessions
  groupRoom = new Map<string, number>();

  static bump(map: Map<string, number>, key: string, delta: number) {
    const next = (map.get(key) || 0) + delta;
    if (next === 0) map.delete(key);
    else map.set(key, next);
  }
}

export class ClientScheduler {
  private input: SchedulerInput;
  private days: string[];
  private slots: TimeSlot[];
  private rooms: Room[];
  private courses: Course[];
  private facultyById: Map<string, Faculty>;
  private config: OptimizerConfig;
  private weights: Weights;
  private sessions: InternalSession[] = [];
  private domains: Placement[][] = [];
  private groups: string[];
  private groupHours = new Map<string, number>();
  private rng: () => number;
  private cache = new Map<string, ScorePair>();
  private ignoredLocks: string[] = [];

  constructor(input: SchedulerInput) {
    this.input = input;
    this.days = input.days;
    this.slots = input.slots;
    this.rooms = input.rooms;
    this.courses = input.courses;
    this.facultyById = new Map(input.faculty.map((f) => [f.id, f]));
    this.config = input.config;
    this.weights = constraintWeights(input.constraints);
    this.rng = makeRng(input.config.seed);
    const groupSet = new Set<string>();
    input.courses.forEach((c) => allGroupsOf(c).forEach((g) => groupSet.add(g)));
    this.groups = Array.from(groupSet);

    const locked = input.locked || {};
    const knownSessionIds = new Set<string>();
    input.courses.forEach((course, courseIndex) => {
      for (const gid of allGroupsOf(course)) {
        Occupancy.bump(this.groupHours, gid, course.weekly_sessions * course.duration_slots);
      }
      for (let n = 1; n <= course.weekly_sessions; n++) {
        const id = `${course.id}-${n}`;
        knownSessionIds.add(id);
        let lockedPlacement: Placement | null = null;
        const lock = locked[id];
        if (lock) {
          const d = this.days.indexOf(lock.day);
          const s = this.slots.findIndex((slot) => slot.id === lock.slot_id);
          const r = this.rooms.findIndex((room) => room.id === lock.room_id);
          if (d >= 0 && s >= 0 && r >= 0) lockedPlacement = [d, s, r];
          else this.ignoredLocks.push(id);
        }
        this.sessions.push({ id, courseIndex, locked: lockedPlacement });
      }
    });

    for (const id of Object.keys(locked)) {
      if (!knownSessionIds.has(id)) this.ignoredLocks.push(id);
    }

    this.domains = this.sessions.map((session, index) =>
      session.locked ? [session.locked] : this.computeDomain(index),
    );
  }

  // ------------------------------------------------------------------
  // Domain & feasibility
  // ------------------------------------------------------------------

  private course(index: number): Course {
    return this.courses[this.sessions[index].courseIndex];
  }

  private isUnavailable(facultyId: string, dayIdx: number, start: number, duration: number): boolean {
    const faculty = this.facultyById.get(facultyId);
    if (!faculty || faculty.unavailable_slots.length === 0) return false;
    const day = this.days[dayIdx];
    for (let k = start; k < start + duration; k++) {
      if (faculty.unavailable_slots.includes(`${day}|${this.slots[k].id}`)) return true;
    }
    return false;
  }

  private roomFits(course: Course, room: Room): boolean {
    return (
      room.room_type === course.room_type &&
      room.capacity >= course.capacity &&
      missingFeatures(course, room).length === 0
    );
  }

  private computeDomain(index: number): Placement[] {
    const course = this.course(index);
    if (!this.facultyById.has(course.faculty_id)) return [];
    const placements: Placement[] = [];
    for (let d = 0; d < this.days.length; d++) {
      for (let s = 0; s < this.slots.length; s++) {
        if (!spanIsContiguous(this.slots, s, course.duration_slots)) continue;
        if (this.isUnavailable(course.faculty_id, d, s, course.duration_slots)) continue;
        for (let r = 0; r < this.rooms.length; r++) {
          if (this.roomFits(course, this.rooms[r])) placements.push([d, s, r]);
        }
      }
    }
    return placements;
  }

  /** Explains why a session has an empty domain or was left unassigned. */
  private unassignedReason(index: number): string {
    const course = this.course(index);
    if (!this.facultyById.has(course.faculty_id)) {
      return `Teacher '${course.faculty_id}' no longer exists — assign a teacher to this subject.`;
    }
    const rooms = this.rooms.filter((room) => this.roomFits(course, room));
    if (rooms.length === 0) {
      const req = normalizeFeatures(course.required_features);
      const featText = req.length ? ` with feature(s): ${req.join(", ")}` : "";
      return `No ${course.room_type === "lab" ? "lab" : "classroom"} seats ${course.capacity} students${featText}.`;
    }
    let contiguousStarts = 0;
    for (let s = 0; s < this.slots.length; s++) {
      if (spanIsContiguous(this.slots, s, course.duration_slots)) contiguousStarts++;
    }
    if (contiguousStarts === 0) {
      return `A ${course.duration_slots}-hour block does not fit between breaks in the day.`;
    }
    if (this.domains[index].length === 0) {
      return `The teacher is unavailable in every ${course.duration_slots}-hour block.`;
    }
    return "Every compatible slot is taken (room, teacher, section or teacher's daily limit). Add a room, free the teacher, or reduce periods.";
  }

  private cellKeys(index: number, p: Placement): string[] {
    const course = this.course(index);
    const [d, s, r] = p;
    const roomId = this.rooms[r].id;
    const keys: string[] = [];
    const end = Math.min(this.slots.length, s + course.duration_slots);
    const gids = allGroupsOf(course);
    for (let k = Math.max(0, s); k < end; k++) {
      keys.push(`r|${d}|${k}|${roomId}`, `f|${d}|${k}|${course.faculty_id}`);
      for (const gid of gids) keys.push(`g|${d}|${k}|${gid}`);
    }
    return keys;
  }

  private add(occ: Occupancy, index: number, p: Placement, delta: 1 | -1) {
    const course = this.course(index);
    for (const key of this.cellKeys(index, p)) Occupancy.bump(occ.cells, key, delta);
    Occupancy.bump(occ.load, `${course.faculty_id}|${p[0]}`, delta * course.duration_slots);
    Occupancy.bump(occ.courseDay, `${course.id}|${p[0]}`, delta);
    for (const gid of allGroupsOf(course)) {
      Occupancy.bump(occ.groupDay, `${gid}|${p[0]}`, delta * course.duration_slots);
      Occupancy.bump(occ.groupRoom, `${gid}|${this.rooms[p[2]].id}`, delta);
    }
  }

  private canPlace(index: number, p: Placement, occ: Occupancy): boolean {
    const course = this.course(index);
    for (const key of this.cellKeys(index, p)) {
      if (occ.cells.has(key)) return false;
    }
    const faculty = this.facultyById.get(course.faculty_id);
    const max = faculty?.max_daily_sessions ?? 4;
    const load = occ.load.get(`${course.faculty_id}|${p[0]}`) || 0;
    return load + course.duration_slots <= max;
  }

  /** Incremental soft cost of putting session `index` at `p` given what is already placed. */
  private placementCost(index: number, p: Placement, occ: Occupancy): number {
    const course = this.course(index);
    const faculty = this.facultyById.get(course.faculty_id);
    const [d, s, r] = p;
    const w = this.weights;
    let cost = 0;

    if (faculty && faculty.preferred_slots.length > 0 && !faculty.preferred_slots.includes(this.slots[s].id)) {
      cost += w.preference * 3;
    }

    cost += (occ.courseDay.get(`${course.id}|${d}`) || 0) * 4 * w.spread;

    const gids = allGroupsOf(course);
    for (const gid of gids) {
      const target = Math.ceil((this.groupHours.get(gid) || 0) / Math.max(1, this.days.length));
      const dayLoad = occ.groupDay.get(`${gid}|${d}`) || 0;
      cost += Math.max(0, dayLoad + course.duration_slots - target) * 1.5 * w.balance;

      if (w.gaps > 0 && dayLoad > 0) {
        let nearest = Infinity;
        for (let k = 0; k < this.slots.length; k++) {
          if (!occ.cells.has(`g|${d}|${k}|${gid}`)) continue;
          const dist = k < s ? s - k : k - (s + course.duration_slots - 1);
          nearest = Math.min(nearest, dist);
        }
        if (Number.isFinite(nearest) && nearest > 1) cost += (nearest - 1) * 1.5 * w.gaps;
      }

      if (w.stability > 0 && course.room_type === "lecture") {
        const sameRoom = occ.groupRoom.get(`${gid}|${this.rooms[r].id}`) || 0;
        if (sameRoom === 0) {
          let usedOther = false;
          for (const key of occ.groupRoom.keys()) {
            if (key.startsWith(`${gid}|`)) {
              usedOther = true;
              break;
            }
          }
          if (usedOther) cost += 1.0 * w.stability;
        }
      }
    }

    return cost;
  }

  private shuffled<T>(array: T[]): T[] {
    const copy = array.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  private chooseFor(index: number, occ: Occupancy, sample: number, noise: number): Placement | null {
    let best: Placement | null = null;
    let bestCost = Infinity;
    let found = 0;
    for (const p of this.shuffled(this.domains[index])) {
      if (!this.canPlace(index, p, occ)) continue;
      const cost = this.placementCost(index, p, occ) + (noise > 0 ? this.rng() * noise : 0);
      if (cost < bestCost) {
        bestCost = cost;
        best = p;
      }
      if (++found >= sample) break;
    }
    return best;
  }

  // ------------------------------------------------------------------
  // Operators
  // ------------------------------------------------------------------

  /**
   * Keeps every non-conflicting gene, removes the rest and re-inserts them
   * most-constrained-first into the best feasible placement available.
   */
  repair(chromosome: Chromosome): Chromosome {
    const repaired = chromosome.slice();
    const occ = new Occupancy();
    const displaced: number[] = [];

    // Locked sessions always win.
    this.sessions.forEach((session, index) => {
      if (session.locked) {
        repaired[index] = session.locked;
        this.add(occ, index, session.locked, 1);
      }
    });

    for (let index = 0; index < repaired.length; index++) {
      if (this.sessions[index].locked) continue;
      const p = repaired[index];
      if (p && this.canPlace(index, p, occ)) {
        this.add(occ, index, p, 1);
      } else {
        repaired[index] = null;
        displaced.push(index);
      }
    }

    displaced.sort((a, b) => this.domains[a].length - this.domains[b].length);
    for (const index of displaced) {
      const p = this.chooseFor(index, occ, 30, 0);
      if (p) {
        repaired[index] = p;
        this.add(occ, index, p, 1);
      }
    }
    return repaired;
  }

  private seedCandidate(): Chromosome {
    const chromosome: Chromosome = new Array(this.sessions.length).fill(null);
    const occ = new Occupancy();
    this.sessions.forEach((session, index) => {
      if (session.locked) {
        chromosome[index] = session.locked;
        this.add(occ, index, session.locked, 1);
      }
    });

    const order = this.sessions
      .map((_, index) => index)
      .filter((index) => !this.sessions[index].locked)
      .sort((a, b) => {
        const byDomain = this.domains[a].length - this.domains[b].length;
        if (byDomain !== 0) return byDomain;
        const byDuration = this.course(b).duration_slots - this.course(a).duration_slots;
        if (byDuration !== 0) return byDuration;
        return this.course(b).capacity - this.course(a).capacity;
      });

    for (const index of order) {
      const p = this.chooseFor(index, occ, 24, 1.5);
      if (p) {
        chromosome[index] = p;
        this.add(occ, index, p, 1);
      }
    }
    return chromosome;
  }

  private crossover(left: Chromosome, right: Chromosome): Chromosome {
    const fromLeft = new Map(this.groups.map((g) => [g, this.rng() < 0.5]));
    const child: Chromosome = this.sessions.map((session, index) => {
      if (session.locked) return session.locked;
      return fromLeft.get(this.course(index).group_id) ? left[index] : right[index];
    });
    return this.repair(child);
  }

  /**
   * Two mutation moves (memetic GA):
   *  - guided: pull a section's worst-placed sessions out and let repair re-insert
   *    them at the cheapest feasible placement;
   *  - random: jump a gene to any placement in its domain (keeps diversity).
   */
  private mutate(chromosome: Chromosome, rate: number): Chromosome {
    const mutated = chromosome.slice();
    const movable: number[] = [];
    for (let index = 0; index < mutated.length; index++) {
      if (!this.sessions[index].locked && this.domains[index].length > 1) movable.push(index);
    }
    if (movable.length === 0) return mutated;

    // Expected number of genes touched, at least one.
    const count = Math.max(1, Math.round(movable.length * rate * 0.25));
    const guided = this.rng() < 0.7;

    if (guided) {
      const group = this.course(movable[Math.floor(this.rng() * movable.length)]).group_id;
      const inGroup = this.shuffled(movable.filter((i) => this.course(i).group_id === group));
      for (const index of inGroup.slice(0, Math.max(1, Math.min(inGroup.length, count + 1)))) {
        mutated[index] = null;
      }
    } else {
      for (const index of this.shuffled(movable).slice(0, count)) {
        const domain = this.domains[index];
        mutated[index] = domain[Math.floor(this.rng() * domain.length)];
      }
    }
    return this.repair(mutated);
  }

  private tournament(population: Chromosome[]): Chromosome {
    const size = Math.max(1, Math.min(this.config.tournament_size, population.length));
    let best = population[Math.floor(this.rng() * population.length)];
    for (let i = 1; i < size; i++) {
      const contender = population[Math.floor(this.rng() * population.length)];
      if (isBetter(this.score(contender), this.score(best))) best = contender;
    }
    return best;
  }

  // ------------------------------------------------------------------
  // Fitness
  // ------------------------------------------------------------------

  private key(chromosome: Chromosome): string {
    let out = "";
    for (const p of chromosome) out += p ? `${p[0]},${p[1]},${p[2]};` : "-;";
    return out;
  }

  score(chromosome: Chromosome): ScorePair {
    const key = this.key(chromosome);
    const cached = this.cache.get(key);
    if (cached) return cached;

    const w = this.weights;
    let hard = 0;
    let soft = 0;
    const cells = new Map<string, number>();
    const load = new Map<string, number>();
    const courseDay = new Map<string, number>();
    const groupDaySlots = new Map<string, number[]>();
    const groupRooms = new Map<string, Set<string>>();

    for (let index = 0; index < chromosome.length; index++) {
      const p = chromosome[index];
      if (!p) {
        hard += 1;
        continue;
      }
      const course = this.course(index);
      const faculty = this.facultyById.get(course.faculty_id);
      const [d, s, r] = p;
      const room = this.rooms[r];

      // Locked placements bypass the domain, so validate them explicitly.
      if (this.sessions[index].locked) {
        if (!room || !this.roomFits(course, room)) hard += 1;
        if (!spanIsContiguous(this.slots, s, course.duration_slots)) hard += 1;
        else if (this.isUnavailable(course.faculty_id, d, s, course.duration_slots)) hard += 1;
      }

      for (const k of this.cellKeys(index, p)) Occupancy.bump(cells, k, 1);
      Occupancy.bump(load, `${course.faculty_id}|${d}`, course.duration_slots);
      Occupancy.bump(courseDay, `${course.id}|${d}`, 1);

      const endSlot = Math.min(this.slots.length, s + course.duration_slots);
      for (const gid of allGroupsOf(course)) {
        const gd = `${gid}|${d}`;
        const list = groupDaySlots.get(gd) || [];
        for (let k = Math.max(0, s); k < endSlot; k++) list.push(k);
        groupDaySlots.set(gd, list);

        if (course.room_type === "lecture" && room) {
          const set = groupRooms.get(gid) || new Set<string>();
          set.add(room.id);
          groupRooms.set(gid, set);
        }
      }

      if (faculty && faculty.preferred_slots.length > 0 && this.slots[s] && !faculty.preferred_slots.includes(this.slots[s].id)) {
        soft += w.preference * 3;
      }
    }

    for (const count of cells.values()) if (count > 1) hard += count - 1;
    for (const [key, hours] of load.entries()) {
      const facultyId = key.slice(0, key.lastIndexOf("|"));
      const max = this.facultyById.get(facultyId)?.max_daily_sessions ?? 4;
      if (hours > max) hard += hours - max;
    }

    for (const count of courseDay.values()) if (count > 1) soft += (count - 1) * 4 * w.spread;

    if (w.gaps > 0) {
      for (const slotsUsed of groupDaySlots.values()) {
        const unique = new Set(slotsUsed);
        if (unique.size < 2) continue;
        const span = Math.max(...unique) - Math.min(...unique) + 1;
        soft += (span - unique.size) * 1.5 * w.gaps;
      }
    }

    if (w.balance > 0) {
      for (const g of this.groups) {
        const loads = this.days.map((_, d) => new Set(groupDaySlots.get(`${g}|${d}`) || []).size);
        soft += (Math.max(...loads) - Math.min(...loads)) * 0.8 * w.balance;
      }
    }

    if (w.stability > 0) {
      for (const set of groupRooms.values()) soft += Math.max(0, set.size - 1) * 1.0 * w.stability;
    }

    const result: ScorePair = [hard, Number(soft.toFixed(2))];
    if (this.cache.size > MAX_CACHE) this.cache.clear();
    this.cache.set(key, result);
    return result;
  }

  private tabuSearch(start: Chromosome, onStep?: (i: number, best: ScorePair) => void): Chromosome {
    let current = start.slice();
    let best = start.slice();
    let bestScore = this.score(best);
    const tabu = new Map<string, number>();
    const movable = this.sessions.map((s, i) => i).filter((i) => !this.sessions[i].locked && this.domains[i].length > 1);
    if (movable.length === 0) return best;
    const movesPerIteration = Math.min(60, movable.length * 4);

    for (let iter = 0; iter < this.config.tabu_iterations; iter++) {
      let chosen: { score: ScorePair; neighbor: Chromosome; move: string } | null = null;
      for (let attempt = 0; attempt < movesPerIteration; attempt++) {
        const index = movable[Math.floor(this.rng() * movable.length)];
        const domain = this.domains[index];
        const p = domain[Math.floor(this.rng() * domain.length)];
        const move = `${index}:${p.join(",")}`;
        const neighbor = current.slice();
        neighbor[index] = p;
        const repaired = this.repair(neighbor);
        const sc = this.score(repaired);
        const isTabu = (tabu.get(move) ?? -1) > iter;
        if (isTabu && !isBetter(sc, bestScore)) continue; // aspiration criterion
        if (!chosen || isBetter(sc, chosen.score)) chosen = { score: sc, neighbor: repaired, move };
      }
      if (!chosen) break;
      current = chosen.neighbor;
      tabu.set(chosen.move, iter + 7);
      if (isBetter(chosen.score, bestScore)) {
        best = chosen.neighbor;
        bestScore = chosen.score;
      }
      onStep?.(iter, bestScore);
    }
    return best;
  }

  // ------------------------------------------------------------------
  // Run
  // ------------------------------------------------------------------

  /** Generator so the same code can run synchronously (tests/server) or yield to the UI between generations. */
  *steps(): Generator<GenerationProgress, ScheduleResponse, void> {
    const started = now();
    const cfg = this.config;
    const popSize = Math.max(2, cfg.population_size);

    let population: Chromosome[] = [];
    for (let i = 0; i < popSize; i++) population.push(this.seedCandidate());
    population.sort((a, b) => compareScores(this.score(a), this.score(b)));
    const seedScore = this.score(population[0]);
    yield { phase: "seed", step: popSize, total: popSize, best: seedScore };

    const convergence: number[] = [];
    let previous: ScorePair | null = null;
    let stagnant = 0;
    let generationsRun = 0;

    for (let gen = 0; gen < cfg.generations; gen++) {
      population.sort((a, b) => compareScores(this.score(a), this.score(b)));
      const currentBest = this.score(population[0]);
      convergence.push(displayFitness(currentBest));
      generationsRun = gen + 1;

      stagnant = previous && previous[0] === currentBest[0] && previous[1] === currentBest[1] ? stagnant + 1 : 0;
      previous = currentBest;

      yield { phase: "genetic", step: gen + 1, total: cfg.generations, best: currentBest };
      if (currentBest[0] === 0 && currentBest[1] === 0) break;

      const next = population.slice(0, Math.min(cfg.elite_size, popSize));
      const progress = gen / Math.max(1, cfg.generations - 1);
      let rate = cfg.mutation_rate * (1.15 - 0.65 * progress);
      if (stagnant >= 6) rate = Math.min(0.6, rate * 2.2);

      while (next.length < popSize) {
        const child = this.crossover(this.tournament(population), this.tournament(population));
        next.push(this.mutate(child, rate));
      }
      population = next;
    }

    population.sort((a, b) => compareScores(this.score(a), this.score(b)));
    let best = population[0];
    const gaScore = this.score(best);

    if (cfg.tabu_iterations > 0) {
      best = this.tabuSearch(best);
      yield { phase: "tabu", step: cfg.tabu_iterations, total: cfg.tabu_iterations, best: this.score(best) };
    }
    const finalScore = this.score(best);

    const result = this.buildResponse(best, convergence, generationsRun, now() - started, {
      seed: seedScore,
      genetic: gaScore,
      tabu: finalScore,
    });
    yield { phase: "done", step: 1, total: 1, best: finalScore };
    return result;
  }

  run(): ScheduleResponse {
    const it = this.steps();
    for (;;) {
      const step = it.next();
      if (step.done) return step.value;
    }
  }

  /** Runs the optimiser while yielding to the browser between generations so the UI stays responsive. */
  async runAsync(onProgress?: (p: GenerationProgress) => void): Promise<ScheduleResponse> {
    const it = this.steps();
    let lastYield = now();
    for (;;) {
      const step = it.next();
      if (step.done) return step.value;
      onProgress?.(step.value);
      if (now() - lastYield > 30) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        lastYield = now();
      }
    }
  }

  private toSessions(chromosome: Chromosome): ScheduledSession[] {
    const out: ScheduledSession[] = [];
    chromosome.forEach((p, index) => {
      if (!p) return;
      const course = this.course(index);
      const faculty = this.facultyById.get(course.faculty_id);
      const [d, s, r] = p;
      out.push({
        session_id: this.sessions[index].id,
        course_id: course.id,
        course_name: course.name,
        faculty_id: course.faculty_id,
        faculty_name: faculty?.name || course.faculty_id,
        group_id: course.group_id,
        ...(course.extra_groups && course.extra_groups.length > 0 ? { extra_groups: course.extra_groups } : {}),
        day: this.days[d],
        slot_id: this.slots[s].id,
        slot_label: this.slots[s].label,
        room_id: this.rooms[r].id,
        room_name: this.rooms[r].name,
        duration_slots: course.duration_slots,
        color: course.color,
        is_locked: !!this.sessions[index].locked,
      });
    });
    return sortSessions(out, this.days, this.slots);
  }

  private buildResponse(
    best: Chromosome,
    convergence: number[],
    generations: number,
    elapsed: number,
    phaseScores: { seed: ScorePair; genetic: ScorePair; tabu: ScorePair },
  ): ScheduleResponse {
    const [hard, soft] = this.score(best);
    const sessions = this.toSessions(best);
    const unassigned: UnassignedSession[] = [];
    best.forEach((p, index) => {
      if (p) return;
      const course = this.course(index);
      unassigned.push({
        session_id: this.sessions[index].id,
        course_id: course.id,
        course_name: course.name,
        group_id: course.group_id,
        reason: this.unassignedReason(index),
      });
    });

    const warnings: string[] = [];
    if (unassigned.length > 0) {
      warnings.push(`${unassigned.length} session(s) could not be placed without breaking a hard rule.`);
    }
    if (this.ignoredLocks.length > 0) {
      warnings.push(`Ignored ${this.ignoredLocks.length} outdated lock(s): ${this.ignoredLocks.slice(0, 5).join(", ")}.`);
    }

    return {
      institution: this.input.institution,
      term: this.input.term,
      status: hard === 0 && unassigned.length === 0 ? "feasible" : "needs_review",
      sessions,
      metrics: {
        hard_conflicts: hard - unassigned.length,
        soft_penalty: soft,
        preference_fit: preferenceFit(sessions, this.input.faculty),
        room_utilisation: roomUtilisation(sessions, this.rooms, this.days, this.slots),
        scheduled_sessions: sessions.length,
        unassigned_sessions: unassigned.length,
      },
      run: {
        algorithm: "Greedy seeding + Genetic Algorithm + Repair + Tabu Search",
        generations,
        tabu_iterations: this.config.tabu_iterations,
        seed: this.config.seed,
        convergence,
        execution_ms: Math.round(elapsed),
        engine: "browser",
        phase_scores: phaseScores,
      },
      warnings,
      unassigned,
      generated_at: new Date().toISOString(),
    };
  }

  /** Score an arbitrary (possibly hand-edited) timetable with the same fitness function the GA uses. */
  evaluate(sessions: ScheduledSession[]): ScorePair {
    const chromosome: Chromosome = this.sessions.map((session) => {
      const found = sessions.find((s) => s.session_id === session.id);
      if (!found) return null;
      const d = this.days.indexOf(found.day);
      const s = this.slots.findIndex((slot) => slot.id === found.slot_id);
      const r = this.rooms.findIndex((room) => room.id === found.room_id);
      return d >= 0 && s >= 0 && r >= 0 ? ([d, s, r] as Placement) : null;
    });
    return this.score(chromosome);
  }
}

// ----------------------------------------------------------------------
// Helpers shared with the UI
// ----------------------------------------------------------------------

function now(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

export function displayFitness([hard, soft]: ScorePair): number {
  return Number((1 / (1 + hard * 1000 + soft)).toFixed(4));
}

export function sortSessions(sessions: ScheduledSession[], days: string[], slots: TimeSlot[]): ScheduledSession[] {
  return sessions.slice().sort((a, b) => {
    const byDay = days.indexOf(a.day) - days.indexOf(b.day);
    if (byDay !== 0) return byDay;
    const bySlot = slots.findIndex((s) => s.id === a.slot_id) - slots.findIndex((s) => s.id === b.slot_id);
    if (bySlot !== 0) return bySlot;
    return a.group_id.localeCompare(b.group_id);
  });
}

export function preferenceFit(sessions: ScheduledSession[], faculty: Faculty[]): number {
  const byId = new Map(faculty.map((f) => [f.id, f]));
  let total = 0;
  let hits = 0;
  for (const s of sessions) {
    const f = byId.get(s.faculty_id);
    if (!f || f.preferred_slots.length === 0) continue;
    total++;
    if (f.preferred_slots.includes(s.slot_id)) hits++;
  }
  return total === 0 ? 100 : Number(((hits / total) * 100).toFixed(1));
}

export function roomUtilisation(sessions: ScheduledSession[], rooms: Room[], days: string[], slots: TimeSlot[]): number {
  const capacity = rooms.length * days.length * slots.length;
  if (capacity === 0) return 0;
  const used = sessions.reduce((sum, s) => sum + s.duration_slots, 0);
  return Number(((used / capacity) * 100).toFixed(1));
}

export type AuditContext = {
  days: string[];
  slots: TimeSlot[];
  rooms: Room[];
  faculty: Faculty[];
  courses: Course[];
};

/**
 * Independent hard-constraint audit of a concrete timetable. Used after manual
 * moves and edits so the dashboard never shows a stale "0 clashes".
 */
export function auditSchedule(sessions: ScheduledSession[], ctx: AuditContext): ScheduleAudit {
  const issues: AuditIssue[] = [];
  const roomById = new Map(ctx.rooms.map((r) => [r.id, r]));
  const facultyById = new Map(ctx.faculty.map((f) => [f.id, f]));
  const courseById = new Map(ctx.courses.map((c) => [c.id, c]));
  const cells = new Map<string, ScheduledSession[]>();
  const load = new Map<string, { hours: number; ids: string[] }>();

  for (const s of sessions) {
    const dayIdx = ctx.days.indexOf(s.day);
    const start = ctx.slots.findIndex((slot) => slot.id === s.slot_id);
    const room = roomById.get(s.room_id);
    const course = courseById.get(s.course_id);
    const faculty = facultyById.get(s.faculty_id);

    if (dayIdx < 0 || start < 0 || !room || !course) {
      issues.push({
        kind: "unknown_reference",
        session_ids: [s.session_id],
        message: `${s.course_id} refers to a ${!course ? "subject" : !room ? "room" : "day/time"} that no longer exists.`,
      });
      continue;
    }
    if (!spanIsContiguous(ctx.slots, start, s.duration_slots)) {
      const overflow = start + s.duration_slots > ctx.slots.length;
      issues.push({
        kind: overflow ? "out_of_bounds" : "crosses_break",
        session_ids: [s.session_id],
        message: overflow
          ? `${s.course_id} (${s.duration_slots}h) runs past the end of the day on ${s.day}.`
          : `${s.course_id} (${s.duration_slots}h) runs across a break on ${s.day}.`,
      });
    }
    const missing = missingFeatures(course, room);
    if (room.room_type !== course.room_type || room.capacity < course.capacity || missing.length > 0) {
      const parts: string[] = [];
      if (room.room_type !== course.room_type || room.capacity < course.capacity) {
        parts.push(`needs a ${course.room_type} for ${course.capacity}; ${room.name} is a ${room.room_type} for ${room.capacity}`);
      }
      if (missing.length > 0) {
        parts.push(`missing room feature(s): ${missing.join(", ")}`);
      }
      issues.push({
        kind: "room_mismatch",
        session_ids: [s.session_id],
        message: `${s.course_id}: ${parts.join(" · ")}.`,
      });
    }
    if (faculty) {
      for (let k = start; k < Math.min(ctx.slots.length, start + s.duration_slots); k++) {
        if (faculty.unavailable_slots.includes(`${s.day}|${ctx.slots[k].id}`)) {
          issues.push({
            kind: "faculty_unavailable",
            session_ids: [s.session_id],
            message: `${faculty.name} is marked unavailable on ${s.day} at ${ctx.slots[k].id} (${s.course_id}).`,
          });
          break;
        }
      }
      const lk = `${faculty.id}|${s.day}`;
      const entry = load.get(lk) || { hours: 0, ids: [] };
      entry.hours += s.duration_slots;
      entry.ids.push(s.session_id);
      load.set(lk, entry);
    }

    const gids = allGroupsOf({ group_id: s.group_id, extra_groups: s.extra_groups ?? course.extra_groups });
    for (let k = start; k < Math.min(ctx.slots.length, start + s.duration_slots); k++) {
      const keys = [`room|${s.day}|${k}|${s.room_id}`, `faculty|${s.day}|${k}|${s.faculty_id}`];
      for (const gid of gids) keys.push(`group|${s.day}|${k}|${gid}`);
      for (const key of keys) {
        const list = cells.get(key) || [];
        list.push(s);
        cells.set(key, list);
      }
    }
  }

  const seen = new Set<string>();
  for (const [key, list] of cells.entries()) {
    if (list.length < 2) continue;
    const [kind, day, slotIdx, owner] = key.split("|");
    const ids = list.map((s) => s.session_id).sort();
    const dedupe = `${kind}|${owner}|${ids.join(",")}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    const at = `${day} ${ctx.slots[Number(slotIdx)]?.id ?? ""}`;
    const names = list.map((s) => s.course_id).join(" & ");
    issues.push({
      kind: kind === "room" ? "room_clash" : kind === "faculty" ? "faculty_clash" : "group_clash",
      session_ids: ids,
      message:
        kind === "room"
          ? `Room ${list[0].room_name} is double-booked on ${at} (${names}).`
          : kind === "faculty"
            ? `${list[0].faculty_name} teaches two classes on ${at} (${names}).`
            : `Section ${owner} has two classes on ${at} (${names}).`,
    });
  }

  for (const [key, entry] of load.entries()) {
    const facultyId = key.slice(0, key.lastIndexOf("|"));
    const f = facultyById.get(facultyId);
    if (f && entry.hours > f.max_daily_sessions) {
      issues.push({
        kind: "faculty_overload",
        session_ids: entry.ids,
        message: `${f.name} teaches ${entry.hours}h on ${key.slice(key.lastIndexOf("|") + 1)}, above the limit of ${f.max_daily_sessions}.`,
      });
    }
  }

  const required = ctx.courses.reduce((sum, c) => sum + c.weekly_sessions, 0);
  const present = new Set(sessions.map((s) => s.session_id));
  let missing = 0;
  for (const c of ctx.courses) {
    for (let n = 1; n <= c.weekly_sessions; n++) if (!present.has(`${c.id}-${n}`)) missing++;
  }

  return { hard_conflicts: issues.length, issues, missing_sessions: Math.min(missing, required) };
}

/** Extracts the owning course id from a session id (`${courseId}-${number}`). */
export function sessionCourseId(sessionId: string): string {
  const idx = sessionId.lastIndexOf("-");
  return idx > 0 ? sessionId.slice(0, idx) : sessionId;
}

export type MoveOverride = {
  faculty_id?: string;
  faculty_name?: string;
  group_id?: string;
  extra_groups?: string[];
};

/** Issues a proposed move (and optional teacher/section edit) would create for one session. */
export function checkMove(
  sessionId: string,
  target: { day: string; slot_id: string; room_id: string },
  sessions: ScheduledSession[],
  ctx: AuditContext,
  override?: MoveOverride,
): string[] {
  const targetSession = sessions.find((s) => s.session_id === sessionId);
  const room = ctx.rooms.find((r) => r.id === target.room_id);
  const slot = ctx.slots.find((s) => s.id === target.slot_id);
  const effectiveCtx: AuditContext = override && targetSession
    ? {
        ...ctx,
        courses: ctx.courses.map((c) =>
          c.id === targetSession.course_id
            ? {
                ...c,
                ...(override.faculty_id ? { faculty_id: override.faculty_id } : {}),
                ...(override.group_id ? { group_id: override.group_id } : {}),
                ...(override.extra_groups !== undefined ? { extra_groups: override.extra_groups } : {}),
              }
            : c,
        ),
      }
    : ctx;
  const moved = sessions.map((s) => {
    const sameCourse = targetSession && s.course_id === targetSession.course_id;
    const patched = sameCourse && override
      ? {
          ...s,
          ...(override.faculty_id ? { faculty_id: override.faculty_id } : {}),
          ...(override.faculty_name ? { faculty_name: override.faculty_name } : {}),
          ...(override.group_id ? { group_id: override.group_id } : {}),
          ...(override.extra_groups !== undefined ? { extra_groups: override.extra_groups } : {}),
        }
      : s;
    return s.session_id === sessionId
      ? { ...patched, ...target, room_name: room?.name ?? s.room_name, slot_label: slot?.label ?? s.slot_label }
      : patched;
  });
  return auditSchedule(moved, effectiveCtx)
    .issues.filter((issue) => issue.session_ids.includes(sessionId))
    .map((issue) => issue.message);
}

export function validateCapacity(
  days: string[],
  slots: TimeSlot[],
  rooms: Room[],
  faculty: Faculty[],
  courses: Course[],
): ValidationResult {
  const issues: string[] = [];
  const requiredSlots = courses.reduce((acc, c) => acc + c.weekly_sessions * c.duration_slots, 0);
  const availableSlots = rooms.length * days.length * slots.length;

  if (days.length === 0 || slots.length === 0) {
    issues.push("Add at least one teaching day and one period before generating.");
  }
  const findDupes = (ids: string[]) => Array.from(new Set(ids.filter((id, i) => ids.indexOf(id) !== i)));
  const dupCourses = findDupes(courses.map((c) => c.id));
  if (dupCourses.length > 0) issues.push(`Duplicate subject code(s): ${dupCourses.join(", ")}.`);
  const dupRooms = findDupes(rooms.map((r) => r.id));
  if (dupRooms.length > 0) issues.push(`Duplicate room id(s): ${dupRooms.join(", ")}.`);
  const dupFaculty = findDupes(faculty.map((f) => f.id));
  if (dupFaculty.length > 0) issues.push(`Duplicate teacher id(s): ${dupFaculty.join(", ")}.`);

  if (requiredSlots > availableSlots) {
    issues.push(`Not enough room-hours: ${requiredSlots} requested, ${availableSlots} available in the week.`);
  }

  for (const type of ["lecture", "lab"] as const) {
    const need = courses.filter((c) => c.room_type === type).reduce((a, c) => a + c.weekly_sessions * c.duration_slots, 0);
    const have = rooms.filter((r) => r.room_type === type).length * days.length * slots.length;
    if (need > have) issues.push(`${type === "lab" ? "Lab" : "Classroom"} hours: ${need} needed, only ${have} available.`);
  }

  const facultyMap = new Map(faculty.map((f) => [f.id, f]));
  courses.forEach((course) => {
    const matching = rooms.filter(
      (r) => r.room_type === course.room_type && r.capacity >= course.capacity && missingFeatures(course, r).length === 0,
    );
    if (matching.length === 0) {
      const req = normalizeFeatures(course.required_features);
      const featText = req.length ? ` with feature(s): ${req.join(", ")}` : "";
      issues.push(
        `${course.id} (${course.name}) needs a ${course.room_type} room for at least ${course.capacity} students${featText}; none exists.`,
      );
    }
    if (!facultyMap.has(course.faculty_id)) {
      issues.push(`${course.id} (${course.name}) has no valid teacher assigned.`);
    }
    const starts = slots.filter((_, i) => spanIsContiguous(slots, i, course.duration_slots)).length;
    if (starts === 0) {
      issues.push(`${course.id} is ${course.duration_slots}h long, but no block of that length exists between breaks.`);
    }
    if (course.weekly_sessions > days.length) {
      issues.push(
        `${course.id} needs ${course.weekly_sessions} sessions/week but there are only ${days.length} days; some days will repeat it.`,
      );
    }
  });

  const groupDemand = new Map<string, number>();
  courses.forEach((c) => {
    for (const gid of allGroupsOf(c)) {
      groupDemand.set(gid, (groupDemand.get(gid) || 0) + c.weekly_sessions * c.duration_slots);
    }
  });
  const slotsPerWeek = days.length * slots.length;
  groupDemand.forEach((demand, group) => {
    if (demand > slotsPerWeek) issues.push(`Section ${group} needs ${demand} hours/week, but the week has ${slotsPerWeek}.`);
  });

  const facultyDemand = new Map<string, number>();
  courses.forEach((c) =>
    facultyDemand.set(c.faculty_id, (facultyDemand.get(c.faculty_id) || 0) + c.weekly_sessions * c.duration_slots),
  );
  facultyDemand.forEach((demand, id) => {
    const f = facultyMap.get(id);
    if (!f) return;
    const activeSlotIds = new Set(slots.map((s) => s.id));
    const unavailable = new Set(
      f.unavailable_slots.filter((key) => {
        const sep = key.indexOf("|");
        return sep > 0 && days.includes(key.slice(0, sep)) && activeSlotIds.has(key.slice(sep + 1));
      }),
    ).size;
    const maxPossible = Math.max(0, Math.min(f.max_daily_sessions * days.length, slotsPerWeek - unavailable));
    if (demand > maxPossible) {
      issues.push(`${f.name} is assigned ${demand}h/week but can teach at most ${maxPossible}h with current limits.`);
    }
  });

  // Advisory only: the "spread" rule is soft, so repeating a subject on one day is allowed.
  const blocking = issues.filter((i) => !i.includes("some days will repeat it"));
  return {
    feasible: blocking.length === 0,
    issues,
    required_slots: requiredSlots,
    available_slots: availableSlots,
  };
}
