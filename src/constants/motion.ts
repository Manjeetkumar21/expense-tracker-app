/**
 * Shared motion tokens so every screen moves at the same pace.
 * Durations are intentionally short: transitions should feel responsive, not slow.
 */
export const MOTION = {
  /** Quick feedback (list row exits, small state changes). */
  fast: 180,
  /** Default for screen and section entrances. */
  base: 260,
  /** Longer value fills such as progress bars. */
  slow: 600,
  /** Delay between staggered blocks/rows. */
  stagger: 60,
  /** Cap on staggered index so later items don't wait forever. */
  maxStaggerIndex: 6,
  /** Vertical distance (px) a screen travels while fading in. */
  screenOffset: 8,
  /**
   * Wait before focusing a form's first field, so the keyboard opens after the
   * slide-up finishes instead of resizing the window mid-animation.
   */
  formFocusDelay: 340,
  /** Scale applied while a primary action is pressed. */
  pressScale: 0.94,
  spring: { damping: 18, stiffness: 260, mass: 0.6 },
} as const;
