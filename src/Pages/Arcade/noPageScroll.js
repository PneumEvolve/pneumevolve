// Keep the page still while you're in a game.
//
// Inside a game, scrolling should only ever move the list or panel under your finger/mouse:
//   1. Wheel over anything that can't scroll that way → ignored (the page doesn't move).
//   2. A list that hits its end doesn't hand the leftover scroll to the page
//      (overscroll-behavior: contain on everything inside the game).
//   3. scrollWithin(el) scrolls just the nearest scrolling box to show `el`
//      (unlike el.scrollIntoView, which also scrolls the page).
import { useCallback, useRef } from "react";

const scrollsY = (el) => {
  const s = getComputedStyle(el);
  return (s.overflowY === "auto" || s.overflowY === "scroll") && el.scrollHeight > el.clientHeight + 1;
};
const scrollsX = (el) => {
  const s = getComputedStyle(el);
  return (s.overflowX === "auto" || s.overflowX === "scroll") && el.scrollWidth > el.clientWidth + 1;
};

// Can something between the target and the game root take this wheel movement?
function canTake(target, root, dx, dy) {
  for (let el = target; el && el !== root.parentElement; el = el.parentElement) {
    if (el.nodeType !== 1) continue;
    if (dy && scrollsY(el)) {
      if (dy < 0 && el.scrollTop > 0) return true;
      if (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
    }
    if (dx && scrollsX(el)) {
      if (dx < 0 && el.scrollLeft > 0) return true;
      if (dx > 0 && el.scrollLeft + el.clientWidth < el.scrollWidth - 1) return true;
    }
    if (el === root) break;
  }
  return false;
}

let styleCount = 0, styleEl = null;
function attach(root) {
  root.setAttribute("data-no-page-scroll", "");
  if (styleCount++ === 0) {
    styleEl = document.createElement("style");
    styleEl.textContent = "[data-no-page-scroll], [data-no-page-scroll] * { overscroll-behavior: contain; }";
    document.head.appendChild(styleEl);
  }
  const onWheel = (e) => {
    if (e.ctrlKey) return;                                     // pinch-zoom on trackpads: leave it alone
    if (!canTake(e.target, root, e.deltaX, e.deltaY)) e.preventDefault();
  };
  root.addEventListener("wheel", onWheel, { passive: false });
  return () => {
    root.removeEventListener("wheel", onWheel);
    if (--styleCount === 0 && styleEl) { styleEl.remove(); styleEl = null; }
  };
}
// Returns a ref to put on the game's outer element: <div ref={useNoPageScroll()}>.
// It attaches whenever that element appears (even if it shows up after a loading screen).
export function useNoPageScroll() {
  const cleanup = useRef(null);
  return useCallback((el) => {
    if (cleanup.current) { cleanup.current(); cleanup.current = null; }
    if (el) cleanup.current = attach(el);
  }, []);
}

// Scroll only the nearest scrolling box so `el` is at its top (never the page).
export function scrollWithin(el, { offset = 8, smooth = true } = {}) {
  if (!el) return;
  let box = el.parentElement;
  while (box && box !== document.body && !scrollsY(box)) box = box.parentElement;
  if (!box || box === document.body) return;
  const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - offset;
  box.scrollTo({ top: Math.max(0, top), behavior: smooth ? "smooth" : "auto" });
}