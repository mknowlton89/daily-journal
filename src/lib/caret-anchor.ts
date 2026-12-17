/** Room kept clear of the sticky day navigation. */
export const STICKY_NAV_INSET = 52;

export type PopoverPlace = {
  left: number;
  maxHeight: number;
  top?: number;
  bottom?: number;
  width?: number;
};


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
  // Stay under the caret unless that gap is genuinely too short for a menu.
  // A higher cutoff flipped the prompt list up over the date on a phone.
  const above = roomBelow < 96 && roomAbove > roomBelow;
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

const PROMPT_MENU_PREFERRED = 360;
const PROMPT_MENU_CAP = 480;

/**
 * Prompt lists need enough room to show several questions. A phone keyboard
 * often leaves only a short gap under the caret, so the menu uses whichever
 * side fits, and covers the visible page when neither side is tall enough.
 */
export function promptMenuAnchor({
  caretTop,
  caretBottom,
  rootTop,
  rootWidth,
  rootHeight,
  visibleTop,
  visibleBottom,
}: {
  caretTop: number;
  caretBottom: number;
  rootTop: number;
  rootWidth: number;
  rootHeight: number;
  visibleTop: number;
  visibleBottom: number;
}): PopoverPlace {
  const gap = 8;
  const width = Math.min(448, Math.max(240, Math.round(rootWidth - gap * 2)));
  const left = gap;
  const roomBelow = visibleBottom - caretBottom - gap;
  const roomAbove = caretTop - visibleTop - gap;

  if (roomBelow >= PROMPT_MENU_PREFERRED) {
    return {
      left,
      width,
      maxHeight: Math.round(Math.min(roomBelow, PROMPT_MENU_CAP)),
      top: Math.round(caretBottom - rootTop + gap),
    };
  }

  if (roomAbove >= PROMPT_MENU_PREFERRED && roomAbove > roomBelow) {
    return {
      left,
      width,
      maxHeight: Math.round(Math.min(roomAbove, PROMPT_MENU_CAP)),
      bottom: Math.round(rootHeight - (caretTop - rootTop) + gap),
    };
  }

  return {
    left,
    width,
    maxHeight: Math.max(160, Math.round(visibleBottom - visibleTop)),
    top: Math.round(visibleTop - rootTop),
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

let writtenInset: number | null = null;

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

function visibleBand() {
  const height = window.visualViewport?.height ?? window.innerHeight;
  // The visual viewport already ends where the keyboard begins. Menus use
  // that full span; subtracting the browser-bar inset made a short phone
  // viewport look like there was no room under the caret.
  return { top: STICKY_NAV_INSET, bottom: height - 12 };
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

export function placePromptMenu(
  view: Pick<CaretView, "dom" | "coordsAtPos">,
  pos: number
): PopoverPlace {
  const root = view.dom.closest(".journal-editor");
  if (!(root instanceof HTMLElement)) return { top: 8, left: 8, maxHeight: 360, width: 448 };
  const rootRect = root.getBoundingClientRect();
  const coords = view.coordsAtPos(pos);
  const band = visibleBand();
  return promptMenuAnchor({
    caretTop: coords.top,
    caretBottom: coords.bottom,
    rootTop: rootRect.top,
    rootWidth: rootRect.width,
    rootHeight: rootRect.height,
    visibleTop: band.top,
    visibleBottom: band.bottom,
  });
}

/** Touch browsers scroll a focused editor on their own. Desktop still uses ProseMirror. */
export function browserHandlesCaretScroll() {
  return window.matchMedia?.("(pointer: coarse)").matches ?? false;
}
