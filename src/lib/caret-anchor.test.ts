import { describe, expect, it } from "vitest";
import { anchorToCaret, caretScrollDelta, keyboardInset, promptMenuAnchor } from "@/lib/caret-anchor";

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

  it("keeps the menu under the caret when a phone still has a short gap below", () => {
    const place = anchorToCaret({
      caretTop: 180,
      caretBottom: 204,
      caretLeft: 40,
      menuWidth: 320,
      visibleTop: 52,
      visibleBottom: 312,
      ...root,
    });
    expect(place.top).toBe(12);
    expect(place.bottom).toBeUndefined();
    expect(place.maxHeight).toBe(100);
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

describe("promptMenuAnchor", () => {
  const frame = { rootTop: 180, rootWidth: 340, rootHeight: 900 };

  it("keeps a tall gap under the caret and uses the editor width", () => {
    const place = promptMenuAnchor({
      caretTop: 220,
      caretBottom: 244,
      visibleTop: 52,
      visibleBottom: 760,
      ...frame,
    });
    expect(place.top).toBe(244 - frame.rootTop + 8);
    expect(place.bottom).toBeUndefined();
    expect(place.left).toBe(8);
    expect(place.width).toBe(340 - 16);
    expect(place.maxHeight).toBe(480);
  });

  it("opens above the caret when that side can hold the list", () => {
    const place = promptMenuAnchor({
      caretTop: 640,
      caretBottom: 664,
      visibleTop: 52,
      visibleBottom: 720,
      ...frame,
    });
    expect(place.top).toBeUndefined();
    expect(place.bottom).toBe(frame.rootHeight - (640 - frame.rootTop) + 8);
    expect(place.maxHeight).toBe(480);
    expect(place.width).toBe(324);
  });

  it("covers the visible page when the keyboard leaves no tall side", () => {
    const place = promptMenuAnchor({
      caretTop: 280,
      caretBottom: 304,
      visibleTop: 52,
      visibleBottom: 420,
      ...frame,
    });
    expect(place.top).toBe(52 - frame.rootTop);
    expect(place.maxHeight).toBe(420 - 52);
    expect(place.width).toBe(324);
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
