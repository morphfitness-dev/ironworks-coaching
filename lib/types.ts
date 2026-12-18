export type UserRole = "coach" | "client";

export type UsersProfile = {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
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

export type ScheduleEntry = {
  id: string;
  client_id: string;
  session_id: string;
  coach_id: string;
  date: string;
  time: string;
  note: string;
  done: boolean;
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
