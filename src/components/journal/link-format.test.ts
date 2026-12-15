import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";
import { filterSlashCommands, readSlash } from "@/components/journal/slash-menu";
import {
  linkSelectionOnPaste,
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
});
