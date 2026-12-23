// Interactive, self-paced guided versions of 21 drills that already exist in
// BREATH_DRILLS (breathDrills.ts) — a paced "breathing orb" animation with
// synthesised audio cues, before/after check-ins, and a safety stop-reason
// flow, in place of a plain demo clip. Each is a single self-contained
// static HTML file (public/breath-guides/*.html, served as-is by Next.js —
// no server code of ours runs for them) ported from a pre-alpha build of
// this app ("The Breath Connection"). They auto-detect being embedded via
// an `assignmentId` URL param (see SessionPlayer.tsx) and report completion
// via `window.postMessage({tbc: true, payload}, ...)` — a convention the
// files themselves define, not something this app controls.
//
// Gated behind ENABLE_GUIDED_BREATH_DRILLS (off by default): see
// guidedBreathDrillsEnabled() below. Turning it off doesn't just hide the
// button — app/client/page.tsx never builds the id→path map at all, so
// every item renders exactly as it did before this feature existed.
export const BREATH_GUIDE_PATH: Record<string, string> = {
  FB01: "/breath-guides/FB01_Three_Dimensions.html",
  FB02: "/breath-guides/FB02_Small_Breath_Holds.html",
  FB03: "/breath-guides/FB03_Breathe_Light_Air_Hunger.html",
  FB04: "/breath-guides/FB04_Breathe_Light_Finger.html",
  FB05: "/breath-guides/FB05_Breathe_Light_Cupped_Hands.html",
  FB06: "/breath-guides/FB06_Functional_Breathing_Practice.html",
  FB07: "/breath-guides/FB07_Functional_Breathing_Lying_Down.html",
  FB08: "/breath-guides/FB08_Light_Slow_Deep.html",
  FB09: "/breath-guides/FB09_Diaphragm_Breath_Hold.html",
  FB10: "/breath-guides/FB10_Full_Exhale.html",
  FB11: "/breath-guides/FB11_Breathe_Deep_Hands_On_Sides.html",
  FB12: "/breath-guides/FB12_Diaphragm_Lying_On_Back.html",
  FB13: "/breath-guides/FB13_Diaphragm_Lying_On_Front.html",
  MF1: "/breath-guides/MF1_90_90_Postural_Release.html",
  MF2: "/breath-guides/MF2_Ribcage_Mobility.html",
  MF3: "/breath-guides/MF3_BOLT_Nasal_Priming.html",
  MF4: "/breath-guides/MF4_Exhale_Hold_In_Stretch.html",
  MF5: "/breath-guides/MF5_Slow_Breathing_In_Stretch.html",
  MF6: "/breath-guides/MF6_Left_Nostril_Breathing.html",
  MF7: "/breath-guides/MF7_Pre_Movement_Routine.html",
  MF8: "/breath-guides/MF8_During_Treatment_And_Settling.html",
};

/** Server-side only — reads the raw env var directly so a missing/unset
 * value (the shipped default) reliably means "off", not "on by accident". */
export function guidedBreathDrillsEnabled(): boolean {
  return process.env.ENABLE_GUIDED_BREATH_DRILLS === "true";
}
