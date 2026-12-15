import type { Editor } from "@tiptap/core";
import type { EditorView } from "@tiptap/pm/view";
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

export function openLinkOnModifiedClick(view: EditorView, event: MouseEvent) {
  if (!(event.metaKey || event.ctrlKey) || event.button !== 0) return false;
  const target = event.target;
  if (!(target instanceof Element)) return false;
  const anchor = target.closest("a");
  if (!(anchor instanceof HTMLAnchorElement)) return false;
  const href = anchor.getAttribute("href");
  if (!href) return false;
  window.open(href, "_blank", "noopener,noreferrer");
  event.preventDefault();
  return true;
}
