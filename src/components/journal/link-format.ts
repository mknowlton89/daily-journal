import type { Editor } from "@tiptap/core";
import type { EditorView } from "@tiptap/pm/view";
import { isSafeHref } from "@/lib/entry-document";
import { linkLabel, normalizeLinkHref } from "@/lib/link-href";

const LINK_ATTRS = {
  target: "_blank",
  rel: "noopener noreferrer nofollow",
};

export function applyLinkToSelection(editor: Editor, raw: string) {
  const href = normalizeLinkHref(raw);
  if (!href) return false;
  if (editor.state.selection.empty && !editor.isActive("link")) return false;
  return editor
    .chain()
    .focus()
    .extendMarkRange("link")
    .setLink({ href, ...LINK_ATTRS })
    .run();
}

export function removeLink(editor: Editor) {
  return editor.chain().focus().extendMarkRange("link").unsetLink().run();
}

export function replaceRangeWithLink(
  editor: Editor,
  range: { from: number; to: number },
  raw: string
) {
  const href = normalizeLinkHref(raw);
  const text = linkLabel(raw);
  if (!href || !text) return false;
  return editor
    .chain()
    .focus()
    .insertContentAt(range, {
      type: "text",
      text,
      marks: [{ type: "link", attrs: { href, ...LINK_ATTRS } }],
    })
    .run();
}

/**
 * Slack-style paste: a URL dropped onto highlighted text links that text
 * and leaves the words themselves in place.
 */
export function linkSelectionOnPaste(view: EditorView, event: ClipboardEvent) {
  const { selection } = view.state;
  if (selection.empty) return false;

  const href = normalizeLinkHref(event.clipboardData?.getData("text/plain") ?? "");
  if (!href) return false;

  const mark = view.state.schema.marks.link;
  if (!mark) return false;

  const { from, to } = selection;
  view.dispatch(
    view.state.tr
      .removeMark(from, to, mark)
      .addMark(from, to, mark.create({ href, ...LINK_ATTRS }))
  );
  return true;
}

function clickHitsBox(element: Element, event: MouseEvent) {
  const rects = element.getClientRects();
  if (rects.length === 0) return true;
  let measurable = false;
  for (const rect of rects) {
    if (rect.width === 0 && rect.height === 0) continue;
    measurable = true;
    if (
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom
    ) {
      return true;
    }
  }
  // jsdom reports empty boxes. A real click on the anchor still counts.
  return !measurable;
}

function anchorFromClick(view: EditorView, event: MouseEvent) {
  const target = event.target;
  const element =
    target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
  const anchor = element?.closest("a");
  if (!(anchor instanceof HTMLAnchorElement) || !view.dom.contains(anchor)) return null;
  if (!clickHitsBox(anchor, event)) return null;
  return anchor;
}

/**
 * A plain click follows the link when it lands on the link text.
 * Shift-click still selects the text. Clicks on the rest of the line do not.
 */
export function openLinkOnClick(view: EditorView, _pos: number, event: MouseEvent) {
  if (event.button !== 0 || event.shiftKey) return false;
  const href = anchorFromClick(view, event)?.getAttribute("href");
  if (!href || !isSafeHref(href)) return false;
  window.open(href, "_blank", "noopener,noreferrer");
  event.preventDefault();
  return true;
}
