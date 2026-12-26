// "Breath Bites" — 6 short, self-serve breathing practices a client can
// launch any time from their own dashboard, independent of anything a coach
// has scheduled. Ported from a pre-alpha build of this app ("TBC Online
// v9") — ids match drills that already exist in BREATH_DRILLS
// (breathDrills.ts), so name/description/minutes/hold flag all come from
// there; this file only adds where each one's standalone page lives.
//
// Each page is a small, self-contained static HTML file. Unlike the 21
// guided session drills (breathGuides.ts), these have no "embedded" mode to
// detect — they always show their own Save/Finish button and always post
// their result via window.postMessage({tbc: true, payload}, ...) the same
// way, so the ?assignmentId= param SessionPlayer-style pages check for is
// harmless here, not required.
//
// By design, nothing about a client's own Breath Bite practice is stored or
// shown to their coach — see the README's Breath Bites feature note for why.
export const BREATH_BITE_GUIDE_PATH: Record<string, string> = {
  NU: "/breath-bites/NU-nose-unblocking.html",
  HM: "/breath-bites/HM-humming-exhale.html",
  RB: "/breath-bites/RB-recovery-breathing.html",
  B2: "/breath-bites/B2-physiological-sigh.html",
  B3: "/breath-bites/B3-box-breathing.html",
  MF6: "/breath-guides/MF6_Left_Nostril_Breathing.html",
};

export const BREATH_BITE_IDS = Object.keys(BREATH_BITE_GUIDE_PATH);

/** Server-side only — a missing/unset value (the shipped default) reliably
 * means "off", not "on by accident". Independent of ENABLE_GUIDED_BREATH_DRILLS
 * — this feature doesn't depend on that one being on. */
export function breathBitesEnabled(): boolean {
  return process.env.ENABLE_BREATH_BITES === "true";
}
