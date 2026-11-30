/** Room kept clear of the mobile browser bar that floats above the keyboard. */
export const MOBILE_CHROME_INSET = 72;

/** Room kept clear of the sticky day navigation. */
export const STICKY_NAV_INSET = 52;

export type PopoverPlace = {
  left: number;
  maxHeight: number;
  top?: number;
  bottom?: number;
};

let pointerDown = false;

export function setCaretPointerDown(down: boolean) {
  pointerDown = down;
  if (down) cancelTypingHold();
}

export function anchorToCaret({
  caretTop,
  caretBottom,
  caretLeft,
  rootTop,
  rootLeft,
  rootWidth,
  rootHeight,
  menuWidth,
  visibleTop,
  visibleBottom,
}: {
  caretTop: number;
  caretBottom: number;
  caretLeft: number;
  rootTop: number;
  rootLeft: number;
  rootWidth: number;
  rootHeight: number;
  menuWidth: number;
  visibleTop: number;
  visibleBottom: number;
}): PopoverPlace {
  const gap = 8;
  const roomBelow = visibleBottom - caretBottom - gap;
  const roomAbove = caretTop - visibleTop - gap;
  const above = roomBelow < 120 && roomAbove > roomBelow;
  const left = Math.round(
    Math.max(gap, Math.min(caretLeft - rootLeft, Math.max(gap, rootWidth - menuWidth - gap)))
  );

  if (above) {
    return {
      left,
      maxHeight: Math.max(48, Math.round(roomAbove)),
      bottom: Math.round(rootHeight - (caretTop - rootTop) + gap),
    };
  }

  return {
    left,
    maxHeight: Math.max(48, Math.round(roomBelow)),
    top: Math.round(caretBottom - rootTop + gap),
  };
}

export function caretScrollDelta(
  caretTop: number,
  caretBottom: number,
  visibleTop: number,
  visibleBottom: number
) {
  if (caretBottom > visibleBottom) return caretBottom - visibleBottom;
  if (caretTop < visibleTop) return caretTop - visibleTop;
  return 0;
}

type CaretView = {
  isDestroyed: boolean;
  hasFocus: () => boolean;
  dom: HTMLElement;
  coordsAtPos: (pos: number) => { top: number; bottom: number; left: number };
  state: { selection: { head: number } };
};

/**
 * Height of the keyboard itself. A visual-viewport pan (`offsetTop`) is Safari
 * shifting the page while typing; it is not part of the keyboard, and folding
 * it in makes the bottom padding jump on every key.
 */
export function keyboardInset(layoutHeight: number, visualHeight: number) {
  return Math.max(0, Math.round(layoutHeight - visualHeight));
}

/** A keystroke pan is a short nudge. Anything larger is the keyboard opening. */
const MAX_TYPING_PAN = 160;

/**
 * How far to translate the page so a keystroke pan does not show.
 * `baseline` is where the visual viewport already was before the key.
 */
export function typingPanShift(offsetTop: number, baseline: number, holding: boolean) {
  if (!holding) return 0;
  const delta = Math.round(offsetTop - baseline);
  if (delta <= 0) return 0;
  return Math.min(delta, MAX_TYPING_PAN);
}

let writtenInset: number | null = null;
let typingHold: { x: number; y: number } | null = null;
let typingBaseline = 0;
let holdScrollUntil = 0;
let applyingTypingHold = false;
let typingFrame = 0;
let typingFrameNested = 0;

export function keyboardOverlap() {
  const viewport = window.visualViewport;
  if (!viewport) return 0;
  return keyboardInset(window.innerHeight, viewport.height);
}

export function syncKeyboardOverlap() {
  const next = keyboardOverlap();
  if (writtenInset === next) return;
  writtenInset = next;
  document.documentElement.style.setProperty("--keyboard-overlap", `${next}px`);
}

export function resetKeyboardOverlap() {
  writtenInset = null;
  document.documentElement.style.removeProperty("--keyboard-overlap");
}

export function typingHoldActive() {
  return typingHold !== null;
}

function paintTypingPan(offsetTop: number) {
  const shift = typingPanShift(offsetTop, typingBaseline, typingHold !== null);
  const root = document.documentElement;
  if (shift === 0) {
    root.style.removeProperty("--typing-pan");
    delete root.dataset.typingPan;
    return;
  }
  root.style.setProperty("--typing-pan", `${shift}px`);
  root.dataset.typingPan = "true";
}

function scheduleTypingHold() {
  applyTypingHold();
  cancelAnimationFrame(typingFrame);
  typingFrame = requestAnimationFrame(() => {
    applyTypingHold();
    typingFrameNested = requestAnimationFrame(applyTypingHold);
  });
}

export function cancelTypingHold() {
  const shift = typingPanShift(
    window.visualViewport?.offsetTop ?? 0,
    typingBaseline,
    typingHold !== null
  );
  typingHold = null;
  typingBaseline = 0;
  holdScrollUntil = 0;
  cancelAnimationFrame(typingFrame);
  cancelAnimationFrame(typingFrameNested);
  paintTypingPan(0);
  // Dropping the counter-shift would flash the pan. Scroll by the same
  // amount so the words stay where they were when a finger takes over.
  if (shift !== 0) window.scrollBy(0, -shift);
}

/** Snapshot the page before Safari pans it. A later key keeps that snapshot. */
export function armTypingHold() {
  if (!typingHold) {
    typingBaseline = window.visualViewport?.offsetTop ?? 0;
    typingHold = { x: window.scrollX, y: window.scrollY };
  }
  holdScrollUntil = Date.now() + 800;
  scheduleTypingHold();
}

/** Follow a scroll we performed on purpose, such as bringing the caret above the keyboard. */
export function followTypingScroll() {
  if (!typingHold) typingBaseline = window.visualViewport?.offsetTop ?? 0;
  typingHold = { x: window.scrollX, y: window.scrollY };
  holdScrollUntil = Date.now() + 800;
  scheduleTypingHold();
}

export function applyTypingHold() {
  if (!typingHold || pointerDown || applyingTypingHold) return;
  applyingTypingHold = true;
  try {
    if (
      Date.now() <= holdScrollUntil &&
      (window.scrollX !== typingHold.x || window.scrollY !== typingHold.y)
    ) {
      window.scrollTo(typingHold.x, typingHold.y);
    }
    paintTypingPan(window.visualViewport?.offsetTop ?? 0);
  } finally {
    applyingTypingHold = false;
  }
}

function visibleBand() {
  const height = window.visualViewport?.height ?? window.innerHeight;
  const touch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const inset = touch || keyboardOverlap() > 80 ? MOBILE_CHROME_INSET : 16;
  return { top: STICKY_NAV_INSET, bottom: height - inset };
}

export function placePopover(
  view: Pick<CaretView, "dom" | "coordsAtPos">,
  pos: number,
  menuWidth: number
): PopoverPlace {
  const root = view.dom.closest(".journal-editor");
  if (!(root instanceof HTMLElement)) return { top: 8, left: 8, maxHeight: 240 };
  const rootRect = root.getBoundingClientRect();
  const coords = view.coordsAtPos(pos);
  const band = visibleBand();
  return anchorToCaret({
    caretTop: coords.top,
    caretBottom: coords.bottom,
    caretLeft: coords.left,
    rootTop: rootRect.top,
    rootLeft: rootRect.left,
    rootWidth: rootRect.width,
    rootHeight: rootRect.height,
    menuWidth,
    visibleTop: band.top,
    visibleBottom: band.bottom,
  });
}

export function revealCaret(view: CaretView) {
  if (pointerDown || view.isDestroyed || !view.hasFocus()) return;
  let coords: { top: number; bottom: number };
  try {
    coords = view.coordsAtPos(view.state.selection.head);
  } catch {
    return;
  }
  const band = visibleBand();
  const delta = caretScrollDelta(coords.top, coords.bottom, band.top, band.bottom);
  const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  if (delta !== 0) window.scrollBy(0, delta);
  if (!coarse || !typingHoldActive()) return;
  if (delta !== 0) followTypingScroll();
  else armTypingHold();
}
