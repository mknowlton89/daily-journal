import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";
import { filterSlashCommands, readSlash } from "@/components/journal/slash-menu";
import {
  linkSelectionOnPaste,
  openLinkOnClick,
  replaceRangeWithLink,
} from "@/components/journal/link-format";

function journalEditor(text: string) {
  return new Editor({
    extensions: [
      StarterKit.configure({
        link: {
          openOnClick: false,
          autolink: true,
          linkOnPaste: true,
        },
      }),
    ],
    content: `<p>${text}</p>`,
    editorProps: {
      handlePaste(view, event) {
        return linkSelectionOnPaste(view, event);
      },
      handleClick(view, pos, event) {
        return openLinkOnClick(view, pos, event);
      },
    },
  });
}

function paste(editor: Editor, text: string) {
  const event = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", {
    value: {
      getData: (type: string) => (type === "text/plain" || type === "Text" ? text : ""),
    },
  });
  editor.view.dom.dispatchEvent(event);
}

describe("link format", () => {
  it("is available from the slash menu", () => {
    expect(filterSlashCommands("url").map((item) => item.value)).toEqual(["link"]);
    expect(filterSlashCommands("link").some((item) => item.label === "Link")).toBe(true);
  });

  it("turns highlighted text into a link when a url is pasted", () => {
    const editor = journalEditor("Hello journal");
    editor.commands.setTextSelection({ from: 1, to: 6 });

    paste(editor, "https://example.com/notes\n");

    expect(editor.getText()).toBe("Hello journal");
    expect(editor.isActive("link")).toBe(true);
    expect(editor.getAttributes("link").href).toBe("https://example.com/notes");
    editor.destroy();
  });

  it("still pastes ordinary text over a selection", () => {
    const editor = journalEditor("Hello journal");
    editor.commands.setTextSelection({ from: 1, to: 6 });

    paste(editor, "Goodbye");

    expect(editor.getText()).toBe("Goodbye journal");
    expect(editor.isActive("link")).toBe(false);
    editor.destroy();
  });

  it("inserts a link in place of the slash command", () => {
    const editor = journalEditor("/link");
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    const match = readSlash(editor);
    expect(match?.query).toBe("link");
    if (!match) return;

    expect(replaceRangeWithLink(editor, match, "example.com/today")).toBe(true);
    expect(editor.getText()).toBe("example.com/today");
    expect(editor.isActive("link")).toBe(true);
    expect(editor.getAttributes("link").href).toBe("https://example.com/today");
    editor.destroy();
  });

  it("opens the link in a new tab when it is clicked", () => {
    const editor = journalEditor("Hello journal");
    editor.commands.setTextSelection({ from: 1, to: 6 });
    editor.chain().setLink({ href: "https://example.com/notes" }).run();
    const anchor = editor.view.dom.querySelector("a");
    if (!(anchor instanceof HTMLAnchorElement)) throw new Error("missing link");

    const opened: string[] = [];
    const original = window.open;
    window.open = ((url?: string | URL) => {
      opened.push(String(url));
      return null;
    }) as typeof window.open;

    const event = new MouseEvent("click", { bubbles: true, button: 0 });
    Object.defineProperty(event, "target", { value: anchor });
    const handled = editor.view.someProp("handleClick", (handler) =>
      handler(editor.view, 2, event)
    );

    window.open = original;
    expect(handled).toBe(true);
    expect(opened).toEqual(["https://example.com/notes"]);
    expect(editor.getText()).toBe("Hello journal");
    editor.destroy();
  });

  it("leaves the link in place on shift-click so the text can be selected", () => {
    const editor = journalEditor("Hello journal");
    editor.commands.setTextSelection({ from: 1, to: 6 });
    editor.chain().setLink({ href: "https://example.com/notes" }).run();
    const anchor = editor.view.dom.querySelector("a");
    if (!(anchor instanceof HTMLAnchorElement)) throw new Error("missing link");

    const opened: string[] = [];
    const original = window.open;
    window.open = ((url?: string | URL) => {
      opened.push(String(url));
      return null;
    }) as typeof window.open;

    const event = new MouseEvent("click", { bubbles: true, button: 0, shiftKey: true });
    Object.defineProperty(event, "target", { value: anchor });
    const handled = editor.view.someProp("handleClick", (handler) =>
      handler(editor.view, 2, event)
    );

    window.open = original;
    expect(handled).not.toBe(true);
    expect(opened).toEqual([]);
    editor.destroy();
  });

  it("does not open the link when the click is on the same line but not on the link", () => {
    const editor = journalEditor("Hello journal");
    editor.commands.setTextSelection({ from: 1, to: 6 });
    editor.chain().setLink({ href: "https://example.com/notes" }).run();
    const paragraph = editor.view.dom.querySelector("p");
    if (!(paragraph instanceof HTMLParagraphElement)) throw new Error("missing paragraph");

    const opened: string[] = [];
    const original = window.open;
    window.open = ((url?: string | URL) => {
      opened.push(String(url));
      return null;
    }) as typeof window.open;

    const event = new MouseEvent("click", { bubbles: true, button: 0, clientX: 240, clientY: 12 });
    Object.defineProperty(event, "target", { value: paragraph });
    const handled = editor.view.someProp("handleClick", (handler) =>
      handler(editor.view, editor.state.doc.content.size - 1, event)
    );

    window.open = original;
    expect(handled).not.toBe(true);
    expect(opened).toEqual([]);
    editor.destroy();
  });

  it("does not open the link when the pointer is beside the link text", () => {
    const editor = journalEditor("Hello journal");
    editor.commands.setTextSelection({ from: 1, to: 6 });
    editor.chain().setLink({ href: "https://example.com/notes" }).run();
    const anchor = editor.view.dom.querySelector("a");
    if (!(anchor instanceof HTMLAnchorElement)) throw new Error("missing link");
    anchor.getClientRects = () =>
      [{ left: 8, top: 4, right: 72, bottom: 24, width: 64, height: 20, x: 8, y: 4, toJSON() {} }] as unknown as DOMRectList;

    const opened: string[] = [];
    const original = window.open;
    window.open = ((url?: string | URL) => {
      opened.push(String(url));
      return null;
    }) as typeof window.open;

    const event = new MouseEvent("click", { bubbles: true, button: 0, clientX: 180, clientY: 14 });
    Object.defineProperty(event, "target", { value: anchor });
    const handled = editor.view.someProp("handleClick", (handler) =>
      handler(editor.view, 4, event)
    );

    window.open = original;
    expect(handled).not.toBe(true);
    expect(opened).toEqual([]);
    editor.destroy();
  });
});
