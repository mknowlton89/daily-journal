import { describe, expect, it } from "vitest";
import {
  anchorToCaret,
  caretScrollDelta,
  keyboardInset,
  typingPanShift,
} from "@/lib/caret-anchor";

const root = { rootTop: 200, rootLeft: 16, rootWidth: 360, rootHeight: 900 };

describe("anchorToCaret", () => {
  it("pins the top of the menu to the line under the caret", () => {
    const place = anchorToCaret({
      caretTop: 300,
      caretBottom: 324,
      caretLeft: 40,
      menuWidth: 200,
      visibleTop: 52,
      visibleBottom: 700,
      ...root,
    });
    expect(place.top).toBe(132);
    expect(place.bottom).toBeUndefined();
    expect(place.left).toBe(24);
  });

  it("pins the bottom of the menu to the line above the caret", () => {
    const place = anchorToCaret({
      caretTop: 560,
      caretBottom: 584,
      caretLeft: 40,
      menuWidth: 200,
      visibleTop: 52,
      visibleBottom: 620,
      ...root,
    });
    expect(place.top).toBeUndefined();
    expect(place.bottom).toBe(root.rootHeight - (560 - root.rootTop) + 8);
    expect(place.maxHeight).toBe(560 - 52 - 8);
  });

  it("limits a tall menu to the open space without moving it off the caret", () => {
    const place = anchorToCaret({
      caretTop: 180,
      caretBottom: 204,
      caretLeft: 40,
      menuWidth: 200,
      visibleTop: 52,
      visibleBottom: 400,
      ...root,
    });
    expect(place.top).toBe(12);
    expect(place.maxHeight).toBe(400 - 204 - 8);
  });
});

describe("keyboardInset", () => {
  it("measures the keyboard from the visual height", () => {
    expect(keyboardInset(844, 430)).toBe(414);
  });

  it("stays at zero when the keyboard is closed", () => {
    expect(keyboardInset(844, 844)).toBe(0);
    expect(keyboardInset(844, 900)).toBe(0);
  });
});

describe("typingPanShift", () => {
  it("moves the page back down by the pan a keystroke added", () => {
    expect(typingPanShift(72, 0, true)).toBe(72);
  });

  it("keeps a pan the reader had already scrolled to", () => {
    expect(typingPanShift(172, 100, true)).toBe(72);
    expect(typingPanShift(100, 100, true)).toBe(0);
  });

  it("leaves the page alone when nobody is holding a keystroke", () => {
    expect(typingPanShift(72, 0, false)).toBe(0);
    expect(typingPanShift(0, 0, true)).toBe(0);
    expect(typingPanShift(-4, 0, true)).toBe(0);
  });

  it("does not treat the keyboard opening as a keystroke pan", () => {
    expect(typingPanShift(320, 0, true)).toBe(160);
  });
});

describe("caretScrollDelta", () => {
  it("scrolls down when the caret is behind the keyboard chrome", () => {
    expect(caretScrollDelta(500, 524, 52, 420)).toBe(104);
  });

  it("leaves the caret alone when it is already visible", () => {
    expect(caretScrollDelta(120, 144, 52, 420)).toBe(0);
  });

  it("scrolls up when the caret is under the sticky navigation", () => {
    expect(caretScrollDelta(20, 44, 52, 420)).toBe(-32);
  });
});
