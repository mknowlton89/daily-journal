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

function hrefFromClick(view: EditorView, pos: number, event: MouseEvent) {
  const target = event.target;
  const element = target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
  const fromDom = element?.closest("a")?.getAttribute("href");
  if (fromDom) return fromDom;

  const doc = view.state.doc;
  const clamped = Math.max(1, Math.min(pos, doc.content.size - 1));
  const marks = doc.resolve(clamped).marks();
  const previous = clamped > 1 ? doc.resolve(clamped - 1).marks() : [];
  const href = [...marks, ...previous].find((mark) => mark.type.name === "link")?.attrs.href;
  return typeof href === "string" ? href : null;
}

/** A plain click follows the link. Shift-click still selects the text. */
export function openLinkOnClick(view: EditorView, pos: number, event: MouseEvent) {
  if (event.button !== 0 || event.shiftKey) return false;
  const href = hrefFromClick(view, pos, event);
  if (!href || !isSafeHref(href)) return false;
  window.open(href, "_blank", "noopener,noreferrer");
  event.preventDefault();
  return true;
}
