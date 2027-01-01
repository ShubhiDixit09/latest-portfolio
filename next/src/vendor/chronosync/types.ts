// Copied from github.com/ShubhiDixit09/ChronoSync-updated (app/lib/types.ts). MIT licence in that repository.
export type TimeSlot = {
  id: string;
  label: string;
  /**
   * True when a break (e.g. lunch) separates this slot from the previous one.
   * Multi-slot sessions such as labs are never allowed to run across a break.
   */
  break_before?: boolean;
};

export type LockedPlacement = { day: string; slot_id: string; room_id: string };

export type Room = {
  id: string;
  name: string;
  capacity: number;
  room_type: "lecture" | "lab";
  building: string;
  /** Optional equipment/accessibility tags (e.g. "projector", "computers", "audio"). */
  features?: string[];
};

export type Faculty = {
  id: string;
  name: string;
  initials: string;
  subject: string;
  preferred_slots: string[];
  unavailable_slots: string[];
  max_daily_sessions: number;
  tone: "blue" | "amber" | "rose" | "sage" | "violet" | "sand";
};

export type Course = {
  id: string;
  name: string;
  faculty_id: string;
  group_id: string;
  /** Optional additional sections attending the same session together (combined/elective). */
  extra_groups?: string[];
  room_type: "lecture" | "lab";
  capacity: number;
  weekly_sessions: number;
  duration_slots: number;
  color: "blue" | "amber" | "sage" | "violet" | "sand" | "rose";
  /** Optional room features required by this subject (matched case-insensitively). */
  required_features?: string[];
};

export type OptimizerConfig = {
  population_size: number;
  generations: number;
  mutation_rate: number;
  elite_size: number;
  tournament_size: number;
  tabu_iterations: number;
  seed: number;
};

export type ConstraintSetting = {
  id: string;
  name: string;
  detail: string;
  hard: boolean;
  enabled: boolean;
  weight: number;
};

export type ScheduledSession = {
  session_id: string;
  course_id: string;
  course_name: string;
  faculty_id: string;
  faculty_name: string;
  group_id: string;
  extra_groups?: string[];
  day: string;
  slot_id: string;
  slot_label: string;
  room_id: string;
  room_name: string;
  duration_slots: number;
  color: string;
  is_locked?: boolean;
};

export type ScheduleMetrics = {
  hard_conflicts: number;
  soft_penalty: number;
  preference_fit: number;
  room_utilisation: number;
  scheduled_sessions: number;
  unassigned_sessions: number;
};

/** [hard violations, soft penalty] — compared lexicographically. */
export type ScorePair = [number, number];

export type RunMeta = {
  algorithm: string;
  generations: number;
  tabu_iterations: number;
  seed: number;
  convergence: number[];
  execution_ms: number;
  engine: "browser" | "api";
  /** Best score after greedy seeding, after the GA, and after Tabu refinement. */
  phase_scores?: { seed: ScorePair; genetic: ScorePair; tabu: ScorePair };
};

export type UnassignedSession = {
  session_id: string;
  course_id: string;
  course_name: string;
  group_id: string;
  reason: string;
};

export type ScheduleResponse = {
  institution: string;
  term: string;
  status: "feasible" | "needs_review" | "infeasible";
  sessions: ScheduledSession[];
  metrics: ScheduleMetrics;
  run: RunMeta;
  warnings: string[];
  unassigned?: UnassignedSession[];
  generated_at?: string;
};

export type AuditIssue = {
  kind:
    | "room_clash"
    | "faculty_clash"
    | "group_clash"
    | "room_mismatch"
    | "faculty_unavailable"
    | "faculty_overload"
    | "crosses_break"
    | "out_of_bounds"
    | "unknown_reference";
  session_ids: string[];
  message: string;
};

export type ScheduleAudit = {
  hard_conflicts: number;
  issues: AuditIssue[];
  /** Sessions required by the course list that are not on the timetable. */
  missing_sessions: number;
};

export type GenerationProgress = {
  phase: "seed" | "genetic" | "tabu" | "done";
  step: number;
  total: number;
  best: ScorePair;
};

export type ValidationResult = {
  feasible: boolean;
  issues: string[];
  required_slots: number;
  available_slots: number;
};
