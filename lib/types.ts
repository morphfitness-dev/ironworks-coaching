export type UserRole = "coach" | "client" | "admin";

export type HrvReading = {
  id: string;
  client_id: string;
  coach_id: string;
  captured_by: "coach" | "client";
  rmssd_ms: number;
  mean_rr_ms: number;
  mean_hr_bpm: number;
  duration_seconds: number;
  sample_count: number;
  device_name: string | null;
  recorded_at: string;
};

export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "canceled"
  | "incomplete"
  | "incomplete_expired"
  | "unpaid"
  | "paused"
  | null;

export type UsersProfile = {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: SubscriptionStatus;
};

export type PhaseKey = "endurance" | "hypertrophy" | "strength" | "power";

export type ExerciseRow = {
  exId: number;
  sets: string;
  reps: string;
  wt: string;
  notes: string;
  rest: string;
};

export type CardioFields = {
  mode: string;
  day: string;
  type: string;
  duration: string;
  ratio: string;
  intensity: string;
};

export type Client = {
  id: string;
  coach_id: string;
  user_id: string | null;
  name: string;
  note: string;
  email: string | null;
  invited_at: string | null;
  created_at: string;
};

export type TrainingSession = {
  id: string;
  client_id: string;
  coach_id: string;
  name: string;
  phase: PhaseKey;
  warmup: ExerciseRow[];
  main: ExerciseRow[];
  core: ExerciseRow[];
  cardio: CardioFields;
  created_at: string;
  updated_at: string;
};

export type SessionType = "strength" | "breath";

export type ScheduleEntry = {
  id: string;
  client_id: string;
  session_type: SessionType;
  session_id: string | null;
  breath_session_id: string | null;
  coach_id: string;
  date: string;
  time: string;
  note: string;
  done: boolean;
  done_at: string | null;
  comfort: number | null;
  created_at: string;
};

export type ExerciseVideo = {
  exercise_id: number;
  video_url: string;
  storage_path: string;
  uploaded_at: string;
};

export function blankCardio(): CardioFields {
  return { mode: "", day: "", type: "", duration: "", ratio: "", intensity: "" };
}

// --- Breath work sessions ---------------------------------------------------

export type BreathRow = {
  slot: string;
  drillId: string;
  rounds: string;
  target: string;
  rest: string;
  notes: string;
};

export type DailyPracticeRow = {
  day: string;
  practice: string;
  drillId: string;
  minutes: string;
  intensity: string;
};

export const BREATH_BLOCKS = [
  "warmup",
  "repositioning",
  "main",
  "accessory",
  "core_breath",
  "finish",
] as const;

export type BreathBlock = (typeof BREATH_BLOCKS)[number];

export type BreathSession = {
  id: string;
  client_id: string;
  coach_id: string;
  name: string;
  session_focus: string;
  warmup: BreathRow[];
  repositioning: BreathRow[];
  main: BreathRow[];
  accessory: BreathRow[];
  core_breath: BreathRow[];
  finish: BreathRow[];
  daily_practice: DailyPracticeRow[];
  created_at: string;
  updated_at: string;
};

export function blankDailyPractice(): DailyPracticeRow[] {
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({
    day,
    practice: "",
    drillId: "",
    minutes: "",
    intensity: "",
  }));
}
