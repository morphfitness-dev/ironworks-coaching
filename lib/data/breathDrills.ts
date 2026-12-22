// Static breath-work drill taxonomy, ported from the coach's
// "TBC Breath Work Program Workbook" spreadsheet (Video Library sheet, 43
// drills). A separate library from the strength exercise taxonomy — not
// wired into the session builder. Only video URLs are dynamic — those live
// in the breath_drill_videos table (see
// supabase/migrations/003_breath_drill_videos.sql) and get merged onto
// these records at request time.

export type Position =
  | "Seated"
  | "Lying on back"
  | "Lying on front"
  | "Standing"
  | "Walking"
  | "In a stretch";

export type BreathDrill = {
  id: string;
  name: string;
  pillar: string;
  level: number;
  category: string;
  trains: string;
  description: string;
  minutes: number;
  position: Position;
  hold: boolean;
  healthFlagRule: string;
  tags: string[];
};

export type Pillar = {
  key: string;
  label: string;
  color: string;
};

export const PILLARS: Pillar[] = [
  {
    "key": "Assessment",
    "label": "Assessment",
    "color": "#4A90FF"
  },
  {
    "key": "Biomechanics",
    "label": "Biomechanics",
    "color": "#3ECF8E"
  },
  {
    "key": "Biochemistry",
    "label": "Biochemistry",
    "color": "#F3B62D"
  },
  {
    "key": "Neurophysiology",
    "label": "Neurophysiology",
    "color": "#C17BFF"
  },
  {
    "key": "Movement Freedom",
    "label": "Movement Freedom",
    "color": "#2FD0E0"
  },
  {
    "key": "Breath Bites",
    "label": "Breath Bites",
    "color": "#E4572E"
  }
];

export const BREATH_DRILLS: BreathDrill[] = [
  {
    "id": "I1",
    "name": "BOLT Score Assessment",
    "pillar": "Assessment",
    "level": 0,
    "category": "Intake",
    "trains": "Baseline CO₂ tolerance",
    "description": "Measure your Body Oxygen Level Test score — the gold-standard breath-hold baseline used to track progress across the programme.",
    "minutes": 5,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "assessment",
      "intake"
    ]
  },
  {
    "id": "I2",
    "name": "Breath Intake Questionnaire",
    "pillar": "Assessment",
    "level": 0,
    "category": "Intake",
    "trains": "Symptom profile & breath pattern awareness",
    "description": "Short validated questionnaire covering breathing symptoms, sleep, stress and energy. Used to personalise your programme.",
    "minutes": 5,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "assessment",
      "intake"
    ]
  },
  {
    "id": "I3",
    "name": "Full Breath Assessment",
    "pillar": "Assessment",
    "level": 0,
    "category": "Intake",
    "trains": "Comprehensive baseline",
    "description": "Combined BOLT + questionnaire session for a complete intake snapshot at the start of your 8-week programme.",
    "minutes": 10,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "assessment",
      "intake"
    ]
  },
  {
    "id": "I8",
    "name": "BOLT Score Trend",
    "pillar": "Assessment",
    "level": 0,
    "category": "Tracking",
    "trains": "Progress monitoring",
    "description": "Log repeat BOLT scores throughout the programme and visualise your CO₂ tolerance trend over time.",
    "minutes": 5,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "assessment",
      "tracking"
    ]
  },
  {
    "id": "C9",
    "name": "BOLT Retest",
    "pillar": "Assessment",
    "level": 0,
    "category": "Tracking",
    "trains": "Progress check",
    "description": "Mid-programme or end-of-programme BOLT retest with automatic comparison to your baseline score.",
    "minutes": 5,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "assessment",
      "tracking"
    ]
  },
  {
    "id": "FB12",
    "name": "Diaphragm Activation: Lying on Back",
    "pillar": "Biomechanics",
    "level": 1,
    "category": "Diaphragm",
    "trains": "Diaphragm recruitment — supine",
    "description": "Feel the belly rise and fall with gravity-assisted breathing — the most accessible starting point for athletes learning diaphragmatic breathing.",
    "minutes": 4,
    "position": "Lying on back",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "biomechanics",
      "diaphragm"
    ]
  },
  {
    "id": "FB13",
    "name": "Diaphragm Activation: Lying on Front",
    "pillar": "Biomechanics",
    "level": 1,
    "category": "Diaphragm",
    "trains": "Diaphragm recruitment — prone",
    "description": "Breathe face-down so the belly presses into the floor and the lower back rises — gives strong proprioceptive feedback for diaphragm awareness.",
    "minutes": 4,
    "position": "Lying on front",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "biomechanics",
      "diaphragm"
    ]
  },
  {
    "id": "FB10",
    "name": "Full Exhale",
    "pillar": "Biomechanics",
    "level": 1,
    "category": "Diaphragm",
    "trains": "Diaphragm activation, exhale control",
    "description": "Breathe all the way out to the bottom of the breath to fully engage the diaphragm on the following inhale — resets shallow breathing patterns.",
    "minutes": 5,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "biomechanics",
      "diaphragm"
    ]
  },
  {
    "id": "FB11",
    "name": "Breathe Deep: Hands on Sides",
    "pillar": "Biomechanics",
    "level": 2,
    "category": "Diaphragm",
    "trains": "Lateral diaphragm expansion",
    "description": "Rest hands on the lower ribs and breathe so the ribs widen sideways into the hands — trains 360° diaphragmatic expansion instead of chest rising.",
    "minutes": 5,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "biomechanics",
      "diaphragm"
    ]
  },
  {
    "id": "FB09",
    "name": "Diaphragm Activation Breath Hold",
    "pillar": "Biomechanics",
    "level": 2,
    "category": "Diaphragm",
    "trains": "Diaphragm recruitment, breath-hold awareness",
    "description": "Hold the breath and gently pump the belly to isolate and wake up the diaphragm — a powerful tool for athletes who breathe with the chest.",
    "minutes": 5,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "biomechanics",
      "diaphragm"
    ]
  },
  {
    "id": "FB01",
    "name": "Three Dimensions of Breathing",
    "pillar": "Biomechanics",
    "level": 2,
    "category": "Integrated Pattern",
    "trains": "Light, low and slow breathing integration",
    "description": "Learn and feel the three pillars of functional breathing — light (less air), low (diaphragm-led), and slow (calm rhythm) — then combine all three.",
    "minutes": 7,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "biomechanics",
      "integrated pattern"
    ]
  },
  {
    "id": "FB06",
    "name": "Functional Breathing Practice",
    "pillar": "Biomechanics",
    "level": 3,
    "category": "Integrated Pattern",
    "trains": "Light, low and slow — combined practice",
    "description": "Two guided examples that build light, low and slow breathing simultaneously — the core daily functional breathing session.",
    "minutes": 8,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "biomechanics",
      "integrated pattern"
    ]
  },
  {
    "id": "FB07",
    "name": "Functional Breathing Lying Down",
    "pillar": "Biomechanics",
    "level": 3,
    "category": "Integrated Pattern",
    "trains": "Light, low and slow — supine practice",
    "description": "Light, low and slow breathing practised lying on the back — removes postural effort so athletes can feel the diaphragm more clearly. Ideal before sleep.",
    "minutes": 10,
    "position": "Lying on back",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "biomechanics",
      "integrated pattern"
    ]
  },
  {
    "id": "C6",
    "name": "Nasal Resistance Training",
    "pillar": "Biomechanics",
    "level": 3,
    "category": "Nasal Breathing",
    "trains": "Nasal airway conditioning",
    "description": "Breath-hold walking with nose-breathing-only intervals to open the nasal passages and condition airway resistance under movement.",
    "minutes": 10,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "biomechanics",
      "nasal breathing"
    ]
  },
  {
    "id": "FB02",
    "name": "Small Breath Holds",
    "pillar": "Biochemistry",
    "level": 1,
    "category": "CO₂ Tolerance",
    "trains": "Gentle CO₂ tolerance, breathing recovery",
    "description": "Many short, easy breath holds used as a warm-up or breathing recovery tool — ideal when breathless, anxious, or beginning CO₂ training.",
    "minutes": 8,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "biochemistry",
      "co₂ tolerance"
    ]
  },
  {
    "id": "FB04",
    "name": "Breathe Light: Finger Under Nose",
    "pillar": "Biochemistry",
    "level": 1,
    "category": "Air Hunger",
    "trains": "Breath volume awareness",
    "description": "Use a finger under the nose to feel the airflow, then progressively reduce it to find the edge of comfortable air hunger.",
    "minutes": 4,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "biochemistry",
      "air hunger"
    ]
  },
  {
    "id": "FB05",
    "name": "Breathe Light: Cupped Hands",
    "pillar": "Biochemistry",
    "level": 1,
    "category": "Air Hunger",
    "trains": "Breath volume awareness",
    "description": "Breathe softly into cupped hands held in front of the face — the warm feedback helps athletes locate and sustain air hunger more easily.",
    "minutes": 4,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "biochemistry",
      "air hunger"
    ]
  },
  {
    "id": "FB03",
    "name": "Breathe Light",
    "pillar": "Biochemistry",
    "level": 2,
    "category": "Air Hunger",
    "trains": "Air hunger tolerance, CO₂ sensitivity reduction",
    "description": "Softer, quieter, smaller breaths to create a gentle air hunger sensation — the Buteyko foundation for resetting an overbreathing habit.",
    "minutes": 7,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "biochemistry",
      "air hunger"
    ]
  },
  {
    "id": "SBH",
    "name": "Mini-BOLT Breath Holds",
    "pillar": "Biochemistry",
    "level": 2,
    "category": "CO₂ Tolerance",
    "trains": "Daily CO₂ micro-conditioning",
    "description": "Short repeated hold-and-recover sets designed as a daily micro-practice to chip away at your BOLT score between main sessions.",
    "minutes": 7,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "biochemistry",
      "co₂ tolerance"
    ]
  },
  {
    "id": "C4",
    "name": "Breath Holds — Level 1",
    "pillar": "Biochemistry",
    "level": 2,
    "category": "CO₂ Tolerance",
    "trains": "CO₂ tolerance (beginner)",
    "description": "Short breath holds after a gentle exhale — builds the foundational CO₂ tolerance that underpins every subsequent level.",
    "minutes": 10,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "biochemistry",
      "co₂ tolerance"
    ]
  },
  {
    "id": "C5",
    "name": "Breath Holds — Level 2",
    "pillar": "Biochemistry",
    "level": 3,
    "category": "CO₂ Tolerance",
    "trains": "CO₂ tolerance (intermediate)",
    "description": "Progressively longer holds with reduced-breathing recovery intervals — the core Buteyko method for systematic CO₂ conditioning.",
    "minutes": 12,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "biochemistry",
      "co₂ tolerance"
    ]
  },
  {
    "id": "C7",
    "name": "Altitude Simulation Walk",
    "pillar": "Biochemistry",
    "level": 3,
    "category": "Hypoxic Adaptation",
    "trains": "Hypoxic adaptation, BOLT elevation",
    "description": "Gentle walking with reduced breathing to simulate altitude conditions and drive EPO-mediated red blood cell adaptations.",
    "minutes": 15,
    "position": "Walking",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "biochemistry",
      "hypoxic adaptation"
    ]
  },
  {
    "id": "C8",
    "name": "Pre-Training Breath Primer",
    "pillar": "Biochemistry",
    "level": 3,
    "category": "Performance",
    "trains": "Exercise readiness, O₂ delivery",
    "description": "5-minute breath preparation protocol before training — nasal breathing activation and CO₂ pre-loading for improved exercise performance.",
    "minutes": 5,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "biochemistry",
      "performance"
    ]
  },
  {
    "id": "B2",
    "name": "Physiological Sigh",
    "pillar": "Neurophysiology",
    "level": 1,
    "category": "Stress Regulation",
    "trains": "Rapid stress down-regulation",
    "description": "Double inhale through the nose followed by a long slow exhale — the fastest known voluntary method to reduce physiological arousal.",
    "minutes": 5,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "neurophysiology",
      "stress regulation"
    ]
  },
  {
    "id": "B7",
    "name": "Mouth Breathing Audit",
    "pillar": "Neurophysiology",
    "level": 1,
    "category": "Awareness",
    "trains": "Nasal breathing habit, nervous system baseline",
    "description": "Self-assessment checklist to identify mouth-breathing triggers and set daily habit anchors for nasal breathing.",
    "minutes": 5,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "neurophysiology",
      "awareness"
    ]
  },
  {
    "id": "FB08",
    "name": "Light, Slow and Deep",
    "pillar": "Neurophysiology",
    "level": 1,
    "category": "HRV / Coherence",
    "trains": "HRV, parasympathetic activation",
    "description": "Soft breaths combined with a slow 4-in / 6-out rhythm and diaphragm engagement — a gentle introduction to coherence breathing.",
    "minutes": 6,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "neurophysiology",
      "hrv / coherence"
    ]
  },
  {
    "id": "B1",
    "name": "Coherent Breathing",
    "pillar": "Neurophysiology",
    "level": 2,
    "category": "HRV / Coherence",
    "trains": "HRV, parasympathetic tone",
    "description": "5–6 breaths per minute paced breathing shown to synchronise heart rhythm with the breath cycle and elevate HRV.",
    "minutes": 10,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "neurophysiology",
      "hrv / coherence"
    ]
  },
  {
    "id": "B3",
    "name": "Box Breathing",
    "pillar": "Neurophysiology",
    "level": 2,
    "category": "Focus & Regulation",
    "trains": "Focus, stress regulation",
    "description": "Equal-ratio 4-4-4-4 square breathing used by military and first responders for rapid cognitive reset and stress inoculation.",
    "minutes": 8,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "neurophysiology",
      "focus & regulation"
    ]
  },
  {
    "id": "F1",
    "name": "CO₂ Tolerance Ladder",
    "pillar": "Neurophysiology",
    "level": 2,
    "category": "Nervous System Assessment",
    "trains": "Carbon dioxide tolerance, nervous system mapping",
    "description": "A step-by-step breath-hold ladder that maps your current CO₂ tolerance and the nervous system's response — places you on the programme ladder.",
    "minutes": 8,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "neurophysiology",
      "nervous system assessment"
    ]
  },
  {
    "id": "B4",
    "name": "Nadi Shodhana",
    "pillar": "Neurophysiology",
    "level": 3,
    "category": "Hemispheric Balance",
    "trains": "Hemispheric balance, calm focus",
    "description": "Alternating nostril breathing from the yogic tradition — balances the two cerebral hemispheres and the sympathetic/parasympathetic systems.",
    "minutes": 8,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "neurophysiology",
      "hemispheric balance"
    ]
  },
  {
    "id": "B5",
    "name": "Binaural Beats + Breath",
    "pillar": "Neurophysiology",
    "level": 3,
    "category": "Brain States",
    "trains": "Deep relaxation, focus states",
    "description": "Guided breath pacing layered over binaural audio tones to entrain brainwaves toward alpha or theta states.",
    "minutes": 15,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "neurophysiology",
      "brain states"
    ]
  },
  {
    "id": "F2",
    "name": "Resonance Frequency Finder",
    "pillar": "Neurophysiology",
    "level": 3,
    "category": "HRV / Coherence",
    "trains": "HRV & autonomic calibration",
    "description": "Find the breathing rate (typically 4–7 breaths/min) that maximises your heart-rate variability and activates the baroreflex — your personal coherence frequency.",
    "minutes": 12,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "neurophysiology",
      "hrv / coherence"
    ]
  },
  {
    "id": "MF1",
    "name": "90/90 Postural Release",
    "pillar": "Movement Freedom",
    "level": 1,
    "category": "Phase 1 — Release",
    "trains": "Diaphragm position, postural reset",
    "description": "Lie with hips and knees at 90° and use long out-breaths to release tension in the lower back, hips and ribcage before stretching or training.",
    "minutes": 7,
    "position": "Lying on back",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "movement freedom",
      "phase 1 — release"
    ]
  },
  {
    "id": "MF2",
    "name": "Ribcage Mobility Sequence",
    "pillar": "Movement Freedom",
    "level": 1,
    "category": "Phase 1 — Release",
    "trains": "Thoracic mobility, breath-led movement",
    "description": "Seated rib opening, side-lying rotation and cat-cow, all guided by the breath to open the thorax before stretching or manual therapy.",
    "minutes": 8,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "movement freedom",
      "phase 1 — release"
    ]
  },
  {
    "id": "MF3",
    "name": "BOLT Baseline & Nasal Priming",
    "pillar": "Movement Freedom",
    "level": 2,
    "category": "Phase 2 — Recalibrate",
    "trains": "CO₂ tolerance baseline, nasal priming",
    "description": "Measure your BOLT score, then prime the airways with quiet nasal breathing to set a calm biochemical baseline before stretching.",
    "minutes": 6,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "movement freedom",
      "phase 2 — recalibrate"
    ]
  },
  {
    "id": "MF4",
    "name": "Exhale-Hold in a Stretch",
    "pillar": "Movement Freedom",
    "level": 2,
    "category": "Phase 2 — Recalibrate",
    "trains": "CO₂ tolerance, stretch reflex inhibition",
    "description": "Short, gentle breath-holds at the end of an exhale inside a restricted stretch — reduces stretch-reflex tension and increases range of motion.",
    "minutes": 8,
    "position": "In a stretch",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "movement freedom",
      "phase 2 — recalibrate"
    ]
  },
  {
    "id": "MF5",
    "name": "Slow Breathing During a Stretch",
    "pillar": "Movement Freedom",
    "level": 3,
    "category": "Phase 3 — Regulate",
    "trains": "Autonomic regulation, parasympathetic activation",
    "description": "Maintain a 5.5-second in/out rhythm through a held stretch, then follow the out-breath to deepen the position while staying calm.",
    "minutes": 9,
    "position": "In a stretch",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "movement freedom",
      "phase 3 — regulate"
    ]
  },
  {
    "id": "MF6",
    "name": "Left-Nostril Breathing",
    "pillar": "Movement Freedom",
    "level": 3,
    "category": "Phase 3 — Regulate",
    "trains": "Parasympathetic activation, pre-session calm",
    "description": "Gentle breathing through the left nostril before a session to activate the parasympathetic branch and reduce protective bracing.",
    "minutes": 5,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "movement freedom",
      "phase 3 — regulate"
    ]
  },
  {
    "id": "MF7",
    "name": "Complete Pre-Movement Routine",
    "pillar": "Movement Freedom",
    "level": 4,
    "category": "Phase 4 — Integrate",
    "trains": "Full integration: biomechanics, biochemistry, neurophysiology",
    "description": "Combines a postural release, nasal priming, exhale-holds and slow breathing into one complete warm-up routine before stretching or training.",
    "minutes": 15,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "movement freedom",
      "phase 4 — integrate"
    ]
  },
  {
    "id": "MF8",
    "name": "During Treatment & Settling",
    "pillar": "Movement Freedom",
    "level": 4,
    "category": "Phase 4 — Integrate",
    "trains": "Parasympathetic settling, post-session integration",
    "description": "Long out-breaths at the edge of a stretch during massage or manual therapy, then ten quiet minutes of settling breathing to close the session.",
    "minutes": 12,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "movement freedom",
      "phase 4 — integrate"
    ]
  },
  {
    "id": "NU",
    "name": "Nose Unblocking",
    "pillar": "Breath Bites",
    "level": 1,
    "category": "Quick Fix",
    "trains": "Nasal airway, CO₂ tolerance",
    "description": "One to three rounds of small-hold with gentle head movement — clears a blocked nose in under 2 minutes using natural CO₂ buildup.",
    "minutes": 2,
    "position": "Seated",
    "hold": true,
    "healthFlagRule": "Hide/pause if health check flagged",
    "tags": [
      "breath bites",
      "quick fix"
    ]
  },
  {
    "id": "HM",
    "name": "Humming Exhale",
    "pillar": "Breath Bites",
    "level": 1,
    "category": "Quick Fix",
    "trains": "Nitric oxide, nervous system calm, sinus drainage",
    "description": "Hum gently on every exhale to flood the sinuses with nitric oxide — clears congestion, calms the nervous system, and takes under 3 minutes.",
    "minutes": 3,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "breath bites",
      "quick fix"
    ]
  },
  {
    "id": "RB",
    "name": "Recovery Breathing",
    "pillar": "Breath Bites",
    "level": 1,
    "category": "Wind Down",
    "trains": "Post-exercise recovery, parasympathetic activation",
    "description": "Slow 4-in / 7-out nasal breathing to downregulate the nervous system after exercise, stress or over-breathing. 2 to 10 minutes.",
    "minutes": 5,
    "position": "Seated",
    "hold": false,
    "healthFlagRule": "Allowed",
    "tags": [
      "breath bites",
      "wind down"
    ]
  }
];

export function pillarInfo(key: string): Pillar {
  return PILLARS.find((p) => p.key === key) ?? { key, label: key, color: "#8A93A3" };
}

export function drillById(id: string): BreathDrill | null {
  return BREATH_DRILLS.find((d) => d.id === id) ?? null;
}

// Admin-added drills (supabase/migrations/012_custom_breath_drills.sql) live
// in the database, not here — this app never edits BREATH_DRILLS itself at
// runtime. Row shape as the `breath_drills_custom` table stores it; callers
// fetch it, convert with toBreathDrill, and merge the result in wherever
// they need the full catalog (session builder's picker, library browse,
// the client's guided player) alongside the static array above.
export type CustomBreathDrillRow = {
  id: string;
  name: string;
  pillar: string;
  category: string;
  trains: string;
  description: string;
  minutes: number;
  position: Position;
  hold: boolean;
  health_flag_rule: string;
};

export function toBreathDrill(row: CustomBreathDrillRow): BreathDrill {
  return {
    id: row.id,
    name: row.name,
    pillar: row.pillar,
    level: 0,
    category: row.category,
    trains: row.trains,
    description: row.description,
    minutes: row.minutes,
    position: row.position,
    hold: row.hold,
    healthFlagRule: row.health_flag_rule,
    tags: [],
  };
}
