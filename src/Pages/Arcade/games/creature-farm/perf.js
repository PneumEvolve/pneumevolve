// Keeping tablets cool. A tablet's screen packs 2-3x the pixels of a laptop's
// into a small graphics chip, and some (iPad Pro) redraw 120 times a second.
// Drawing every one of those pixels that often is what makes them hot.

// a finger-first device (phone or tablet)
export const isTouch = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

// canvas pixels per screen point: sharp on a laptop, a little softer (and far
// cooler) on a tablet. 1.5x still looks crisp at arm's length.
export function canvasDpr(max = 2) {
  const dpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
  return Math.min(isTouch ? Math.min(1.5, max) : max, dpr);
}

// frame gate: true when it's time to draw again. fps 60 skips the extra frames
// of a 120Hz screen; fps 30 draws every other frame of a 60Hz one.
// (the 2ms slack keeps a 60Hz screen from dropping to 30 on a slightly early frame)
export function frameGate(fps) {
  const gap = 1000 / fps - 2;
  let last = -1e9;
  return (now) => { if (now - last < gap) return false; last = now; return true; };
}