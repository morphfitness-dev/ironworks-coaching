// Static exercise taxonomy ported from the coach's periodization spreadsheet
// ("NY Stretch Training Hub" prototype). Only video URLs are dynamic — those live
// in the exercise_videos table (see supabase/migrations/002_coaching_data.sql) and
// get merged onto these records at request time.

export type ExerciseGroup =
  | "warmup"
  | "lower"
  | "core"
  | "pull"
  | "push"
  | "accessory"
  | "cardio";

export type Plane = "Sagittal" | "Frontal" | "Transverse";

export type Exercise = {
  id: number;
  name: string;
  group: ExerciseGroup;
  glabel: string;
  cat: string;
  plane: Plane;
};

export type ExerciseWithVideo = Exercise & { video: string | null };

export type Category = {
  key: string;
  label: string;
  color: string;
  warmup?: boolean;
};

export type Phase = {
  key: "endurance" | "hypertrophy" | "strength" | "power";
  label: string;
  sets: string;
  reps: string;
  rest: string;
};

export const EXERCISES: Exercise[] = [
  {
    "id": 1,
    "name": "90/90",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Sagittal"
  },
  {
    "id": 2,
    "name": "All four Belly Lift",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Sagittal"
  },
  {
    "id": 3,
    "name": "Wall Facing Squat with reach",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Sagittal"
  },
  {
    "id": 4,
    "name": "Wall Squat with reach",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Sagittal"
  },
  {
    "id": 5,
    "name": "High Plank Down Dog",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Sagittal"
  },
  {
    "id": 6,
    "name": "Supine Hooklying",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Sagittal"
  },
  {
    "id": 7,
    "name": "Turtle",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Sagittal"
  },
  {
    "id": 8,
    "name": "Half KNeeling with reach",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Sagittal"
  },
  {
    "id": 9,
    "name": "Lond Seated with reach",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Sagittal"
  },
  {
    "id": 10,
    "name": "90/90 with overhead reach",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Frontal"
  },
  {
    "id": 11,
    "name": "All four belly lift with forward reach",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Frontal"
  },
  {
    "id": 12,
    "name": "Supine Hooklying Single Side",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Frontal"
  },
  {
    "id": 13,
    "name": "Turtle with Reach",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Frontal"
  },
  {
    "id": 14,
    "name": "Half Kneeling reach with contra overhead reach",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Frontal"
  },
  {
    "id": 15,
    "name": "Long Seated with one leg bent",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Frontal"
  },
  {
    "id": 16,
    "name": "Side Plank with Reach",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Frontal"
  },
  {
    "id": 17,
    "name": "Supine Twist",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Transverse"
  },
  {
    "id": 18,
    "name": "All four belly lift with Bow Pull",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Transverse"
  },
  {
    "id": 19,
    "name": "HPDD with Cross Reach",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Transverse"
  },
  {
    "id": 20,
    "name": "Supine Cross Connect",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Transverse"
  },
  {
    "id": 21,
    "name": "Turtle with Bow",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Transverse"
  },
  {
    "id": 22,
    "name": "Half kneeling reach with Bow pull",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Transverse"
  },
  {
    "id": 23,
    "name": "Long seated with overhead reach/bow",
    "group": "warmup",
    "glabel": "Warm-Up & Mobility",
    "cat": "Repositioning",
    "plane": "Transverse"
  },
  {
    "id": 24,
    "name": "Heel Elevated Goblet Squat",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Squat/Lunge",
    "plane": "Sagittal"
  },
  {
    "id": 25,
    "name": "Split Goblet Squat",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Squat/Lunge",
    "plane": "Sagittal"
  },
  {
    "id": 26,
    "name": "Knees over toes split Squat",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Squat/Lunge",
    "plane": "Sagittal"
  },
  {
    "id": 27,
    "name": "Front Squat",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Squat/Lunge",
    "plane": "Sagittal"
  },
  {
    "id": 28,
    "name": "Split Squat with Ipsilateral weight",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Squat/Lunge",
    "plane": "Frontal"
  },
  {
    "id": 29,
    "name": "Knees over toes with Ipsilateral",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Squat/Lunge",
    "plane": "Frontal"
  },
  {
    "id": 30,
    "name": "Single arm Front Squat offset weight",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Squat/Lunge",
    "plane": "Frontal"
  },
  {
    "id": 31,
    "name": "Goblet Side Lunge",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Squat/Lunge",
    "plane": "Frontal"
  },
  {
    "id": 32,
    "name": "Contralateral side lunge",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Squat/Lunge",
    "plane": "Transverse"
  },
  {
    "id": 33,
    "name": "Knees Over toes Contralateral",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Squat/Lunge",
    "plane": "Transverse"
  },
  {
    "id": 34,
    "name": "Deadlift",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Hinge",
    "plane": "Sagittal"
  },
  {
    "id": 35,
    "name": "Romanian deadlift",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Hinge",
    "plane": "Sagittal"
  },
  {
    "id": 36,
    "name": "Good Mornings",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Hinge",
    "plane": "Sagittal"
  },
  {
    "id": 37,
    "name": "Single leg Deadlift",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Hinge",
    "plane": "Frontal"
  },
  {
    "id": 38,
    "name": "SingleLeg Romanian",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Hinge",
    "plane": "Frontal"
  },
  {
    "id": 39,
    "name": "Bulgarian Ipsilateral",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Hinge",
    "plane": "Frontal"
  },
  {
    "id": 40,
    "name": "Single Leg deadlift with Contra reach",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Hinge",
    "plane": "Transverse"
  },
  {
    "id": 41,
    "name": "Single leg RDL with Contra reach",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Hinge",
    "plane": "Transverse"
  },
  {
    "id": 42,
    "name": "Bulgarians contralateral",
    "group": "lower",
    "glabel": "Lower Body",
    "cat": "Hinge",
    "plane": "Transverse"
  },
  {
    "id": 43,
    "name": "Knees to elbows with inhale",
    "group": "core",
    "glabel": "Core",
    "cat": "Abs",
    "plane": "Sagittal"
  },
  {
    "id": 44,
    "name": "Single sided Knees to Elbows with Inhale",
    "group": "core",
    "glabel": "Core",
    "cat": "Abs",
    "plane": "Frontal"
  },
  {
    "id": 45,
    "name": "Cross touch Knee to Elbow with inhale",
    "group": "core",
    "glabel": "Core",
    "cat": "Abs",
    "plane": "Transverse"
  },
  {
    "id": 46,
    "name": "Lat pulldown",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Vertical Pull",
    "plane": "Sagittal"
  },
  {
    "id": 47,
    "name": "Pullups",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Vertical Pull",
    "plane": "Sagittal"
  },
  {
    "id": 48,
    "name": "Pullovers",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Vertical Pull",
    "plane": "Sagittal"
  },
  {
    "id": 49,
    "name": "Preacher Curls",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Vertical Pull",
    "plane": "Sagittal"
  },
  {
    "id": 50,
    "name": "Single Sided Pulldown",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Vertical Pull",
    "plane": "Frontal"
  },
  {
    "id": 51,
    "name": "Single Sided Pulldown Ipsilaterl",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Vertical Pull",
    "plane": "Frontal"
  },
  {
    "id": 52,
    "name": "Single Arm Preacher",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Vertical Pull",
    "plane": "Frontal"
  },
  {
    "id": 53,
    "name": "Single Sided Pullover",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Vertical Pull",
    "plane": "Frontal"
  },
  {
    "id": 54,
    "name": "Alternating Preacher Curl",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Vertical Pull",
    "plane": "Transverse"
  },
  {
    "id": 55,
    "name": "Alternating Pullovers",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Vertical Pull",
    "plane": "Transverse"
  },
  {
    "id": 56,
    "name": "Seated row",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Horizontal Pull",
    "plane": "Sagittal"
  },
  {
    "id": 57,
    "name": "Bent over row",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Horizontal Pull",
    "plane": "Sagittal"
  },
  {
    "id": 58,
    "name": "Standing cable Row",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Horizontal Pull",
    "plane": "Sagittal"
  },
  {
    "id": 59,
    "name": "Single Sided Row",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Horizontal Pull",
    "plane": "Frontal"
  },
  {
    "id": 60,
    "name": "Bench Row Ipsilateral",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Horizontal Pull",
    "plane": "Frontal"
  },
  {
    "id": 61,
    "name": "Staggered stance Ipsilateral Standing Row",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Horizontal Pull",
    "plane": "Frontal"
  },
  {
    "id": 62,
    "name": "Bench Row Contralateral",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Horizontal Pull",
    "plane": "Transverse"
  },
  {
    "id": 63,
    "name": "Staggered Stance Contralateral Cable Row",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Horizontal Pull",
    "plane": "Transverse"
  },
  {
    "id": 64,
    "name": "Alternating Cable row",
    "group": "pull",
    "glabel": "Pull",
    "cat": "Horizontal Pull",
    "plane": "Transverse"
  },
  {
    "id": 65,
    "name": "Supine Chest Press",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Sagittal"
  },
  {
    "id": 66,
    "name": "Pushups",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Sagittal"
  },
  {
    "id": 67,
    "name": "Pullovers",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Sagittal"
  },
  {
    "id": 68,
    "name": "Standing Cable Chest Press",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Sagittal"
  },
  {
    "id": 69,
    "name": "Tricep Pushdown",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Sagittal"
  },
  {
    "id": 70,
    "name": "Supine Tricep Extensions",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Sagittal"
  },
  {
    "id": 71,
    "name": "Single Sided Chest Press",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Frontal"
  },
  {
    "id": 72,
    "name": "Single sided tricep pushdown",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Frontal"
  },
  {
    "id": 73,
    "name": "Tricep Pushdown Staggered stance Ipsilateral",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Frontal"
  },
  {
    "id": 74,
    "name": "Single side Supine Tricep Ext",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Frontal"
  },
  {
    "id": 75,
    "name": "Ipsilateral Standing Chest Press",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Frontal"
  },
  {
    "id": 76,
    "name": "Tricep Pushdown with reach",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Transverse"
  },
  {
    "id": 77,
    "name": "Tricep Pushdown staggered stance Contra",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Transverse"
  },
  {
    "id": 78,
    "name": "Alternating Supine Tricep Extensions",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Transverse"
  },
  {
    "id": 79,
    "name": "Alternating Chest Press",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Transverse"
  },
  {
    "id": 80,
    "name": "Contralateral Staggered Stance Chest Press",
    "group": "push",
    "glabel": "Push",
    "cat": "Push",
    "plane": "Transverse"
  },
  {
    "id": 81,
    "name": "Shoulder Press",
    "group": "push",
    "glabel": "Push",
    "cat": "Press",
    "plane": "Sagittal"
  },
  {
    "id": 82,
    "name": "Seated Shoulder Press",
    "group": "push",
    "glabel": "Push",
    "cat": "Press",
    "plane": "Sagittal"
  },
  {
    "id": 83,
    "name": "Long seated Shoulder Press",
    "group": "push",
    "glabel": "Push",
    "cat": "Press",
    "plane": "Sagittal"
  },
  {
    "id": 84,
    "name": "Half Kneeling Shoulder Press",
    "group": "push",
    "glabel": "Push",
    "cat": "Press",
    "plane": "Sagittal"
  },
  {
    "id": 85,
    "name": "Single sided Shoulder Press",
    "group": "push",
    "glabel": "Push",
    "cat": "Press",
    "plane": "Frontal"
  },
  {
    "id": 86,
    "name": "Half Kneeling Ipsilateral Shoulder Press",
    "group": "push",
    "glabel": "Push",
    "cat": "Press",
    "plane": "Frontal"
  },
  {
    "id": 87,
    "name": "Half Kneeling Contralateral",
    "group": "push",
    "glabel": "Push",
    "cat": "Press",
    "plane": "Transverse"
  },
  {
    "id": 88,
    "name": "Alternating Shoulder Press",
    "group": "push",
    "glabel": "Push",
    "cat": "Press",
    "plane": "Transverse"
  },
  {
    "id": 89,
    "name": "Hip Thruster",
    "group": "core",
    "glabel": "Core",
    "cat": "Posterior Core",
    "plane": "Sagittal"
  },
  {
    "id": 90,
    "name": "Kneeling Back Extension",
    "group": "core",
    "glabel": "Core",
    "cat": "Posterior Core",
    "plane": "Sagittal"
  },
  {
    "id": 91,
    "name": "Reverse Hip Ext",
    "group": "core",
    "glabel": "Core",
    "cat": "Posterior Core",
    "plane": "Sagittal"
  },
  {
    "id": 92,
    "name": "Supine Bridge",
    "group": "core",
    "glabel": "Core",
    "cat": "Posterior Core",
    "plane": "Sagittal"
  },
  {
    "id": 93,
    "name": "Back Extension",
    "group": "core",
    "glabel": "Core",
    "cat": "Posterior Core",
    "plane": "Sagittal"
  },
  {
    "id": 94,
    "name": "Hip Extension",
    "group": "core",
    "glabel": "Core",
    "cat": "Posterior Core",
    "plane": "Sagittal"
  },
  {
    "id": 95,
    "name": "SL Hip Bridge",
    "group": "core",
    "glabel": "Core",
    "cat": "Posterior Core",
    "plane": "Sagittal"
  },
  {
    "id": 96,
    "name": "SL Hip Thruster",
    "group": "core",
    "glabel": "Core",
    "cat": "Posterior Core",
    "plane": "Sagittal"
  },
  {
    "id": 97,
    "name": "SL Supine Bridge",
    "group": "core",
    "glabel": "Core",
    "cat": "Posterior Core",
    "plane": "Sagittal"
  },
  {
    "id": 98,
    "name": "Kneeling Chop",
    "group": "core",
    "glabel": "Core",
    "cat": "Rotation",
    "plane": "Sagittal"
  },
  {
    "id": 99,
    "name": "Kneeling Lift",
    "group": "core",
    "glabel": "Core",
    "cat": "Rotation",
    "plane": "Sagittal"
  },
  {
    "id": 100,
    "name": "Kneeling Pallof Press",
    "group": "core",
    "glabel": "Core",
    "cat": "Rotation",
    "plane": "Sagittal"
  },
  {
    "id": 101,
    "name": "Lift",
    "group": "core",
    "glabel": "Core",
    "cat": "Rotation",
    "plane": "Sagittal"
  },
  {
    "id": 102,
    "name": "Pallof Press",
    "group": "core",
    "glabel": "Core",
    "cat": "Rotation",
    "plane": "Sagittal"
  },
  {
    "id": 103,
    "name": "Kneeling Side Toss",
    "group": "core",
    "glabel": "Core",
    "cat": "Rotation",
    "plane": "Sagittal"
  },
  {
    "id": 104,
    "name": "Side Toss",
    "group": "core",
    "glabel": "Core",
    "cat": "Rotation",
    "plane": "Sagittal"
  },
  {
    "id": 105,
    "name": "SS. Chop",
    "group": "core",
    "glabel": "Core",
    "cat": "Rotation",
    "plane": "Sagittal"
  },
  {
    "id": 106,
    "name": "SS. Lift",
    "group": "core",
    "glabel": "Core",
    "cat": "Rotation",
    "plane": "Sagittal"
  },
  {
    "id": 107,
    "name": "SS. Pallof Press",
    "group": "core",
    "glabel": "Core",
    "cat": "Rotation",
    "plane": "Sagittal"
  },
  {
    "id": 108,
    "name": "Adductor",
    "group": "accessory",
    "glabel": "Accessory",
    "cat": "Accessory",
    "plane": "Sagittal"
  },
  {
    "id": 109,
    "name": "Biceps Curl",
    "group": "accessory",
    "glabel": "Accessory",
    "cat": "Accessory",
    "plane": "Sagittal"
  },
  {
    "id": 110,
    "name": "Cable Fly",
    "group": "accessory",
    "glabel": "Accessory",
    "cat": "Accessory",
    "plane": "Sagittal"
  },
  {
    "id": 111,
    "name": "Calf Press",
    "group": "accessory",
    "glabel": "Accessory",
    "cat": "Accessory",
    "plane": "Sagittal"
  },
  {
    "id": 112,
    "name": "Dips",
    "group": "accessory",
    "glabel": "Accessory",
    "cat": "Accessory",
    "plane": "Sagittal"
  },
  {
    "id": 113,
    "name": "Front Raise",
    "group": "accessory",
    "glabel": "Accessory",
    "cat": "Accessory",
    "plane": "Sagittal"
  },
  {
    "id": 114,
    "name": "Hamstring Curl",
    "group": "accessory",
    "glabel": "Accessory",
    "cat": "Accessory",
    "plane": "Sagittal"
  },
  {
    "id": 115,
    "name": "Leg Extension",
    "group": "accessory",
    "glabel": "Accessory",
    "cat": "Accessory",
    "plane": "Sagittal"
  },
  {
    "id": 116,
    "name": "Reverse Curl",
    "group": "accessory",
    "glabel": "Accessory",
    "cat": "Accessory",
    "plane": "Sagittal"
  },
  {
    "id": 117,
    "name": "Reverse Fly",
    "group": "accessory",
    "glabel": "Accessory",
    "cat": "Accessory",
    "plane": "Sagittal"
  },
  {
    "id": 118,
    "name": "Triceps Extension",
    "group": "accessory",
    "glabel": "Accessory",
    "cat": "Accessory",
    "plane": "Frontal"
  },
  {
    "id": 119,
    "name": "Tube Walk",
    "group": "accessory",
    "glabel": "Accessory",
    "cat": "Accessory",
    "plane": "Frontal"
  },
  {
    "id": 120,
    "name": "Elliptical",
    "group": "cardio",
    "glabel": "Cardio",
    "cat": "Cardio",
    "plane": "Sagittal"
  },
  {
    "id": 121,
    "name": "ERG (Row)",
    "group": "cardio",
    "glabel": "Cardio",
    "cat": "Cardio",
    "plane": "Sagittal"
  },
  {
    "id": 122,
    "name": "Jog",
    "group": "cardio",
    "glabel": "Cardio",
    "cat": "Cardio",
    "plane": "Sagittal"
  },
  {
    "id": 123,
    "name": "Run",
    "group": "cardio",
    "glabel": "Cardio",
    "cat": "Cardio",
    "plane": "Sagittal"
  },
  {
    "id": 124,
    "name": "Stairmaster",
    "group": "cardio",
    "glabel": "Cardio",
    "cat": "Cardio",
    "plane": "Sagittal"
  },
  {
    "id": 125,
    "name": "Step Mill",
    "group": "cardio",
    "glabel": "Cardio",
    "cat": "Cardio",
    "plane": "Sagittal"
  },
  {
    "id": 126,
    "name": "Swim",
    "group": "cardio",
    "glabel": "Cardio",
    "cat": "Cardio",
    "plane": "Sagittal"
  },
  {
    "id": 127,
    "name": "Walk",
    "group": "cardio",
    "glabel": "Cardio",
    "cat": "Cardio",
    "plane": "Sagittal"
  }
];

export const CATEGORIES: Category[] = [
  {
    "key": "Repositioning",
    "label": "Warm-Up / Repositioning",
    "color": "#4A90FF",
    "warmup": true
  },
  {
    "key": "Squat/Lunge",
    "label": "Squat / Lunge",
    "color": "#3ECF8E"
  },
  {
    "key": "Hinge",
    "label": "Hinge",
    "color": "#3ECF8E"
  },
  {
    "key": "Vertical Pull",
    "label": "Vertical Pull",
    "color": "#C17BFF"
  },
  {
    "key": "Horizontal Pull",
    "label": "Horizontal Pull",
    "color": "#C17BFF"
  },
  {
    "key": "Push",
    "label": "Push",
    "color": "#E4572E"
  },
  {
    "key": "Press",
    "label": "Press",
    "color": "#E4572E"
  },
  {
    "key": "Accessory",
    "label": "Accessory",
    "color": "#8A93A3"
  },
  {
    "key": "Abs",
    "label": "Core: Anterior",
    "color": "#2FD0E0"
  },
  {
    "key": "Posterior Core",
    "label": "Core: Posterior",
    "color": "#2FD0E0"
  },
  {
    "key": "Rotation",
    "label": "Core: Rotation",
    "color": "#2FD0E0"
  },
  {
    "key": "Cardio",
    "label": "Cardio",
    "color": "#F3B62D"
  }
];

export const PHASES: Phase[] = [
  {
    "key": "endurance",
    "label": "Muscular Endurance",
    "sets": "2-3",
    "reps": "10-15",
    "rest": "<=30s"
  },
  {
    "key": "hypertrophy",
    "label": "Hypertrophy",
    "sets": "3-4",
    "reps": "8-12",
    "rest": "30-60s"
  },
  {
    "key": "strength",
    "label": "Strength",
    "sets": "3-5",
    "reps": "4-8",
    "rest": "60-180s"
  },
  {
    "key": "power",
    "label": "Power",
    "sets": "3-5",
    "reps": "1-5",
    "rest": "120-300s"
  }
];

export function catInfo(key: string): Category {
  return CATEGORIES.find((c) => c.key === key) ?? { key, label: key, color: "#8A93A3" };
}

export function exById(id: number): Exercise | null {
  return EXERCISES.find((e) => e.id === id) ?? null;
}

export function phaseInfo(key: string): Phase {
  return PHASES.find((p) => p.key === key) ?? PHASES[1];
}
