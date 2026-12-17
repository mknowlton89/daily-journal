import { Editor } from "@tiptap/core";
import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import { NodeSelection } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { act, createElement, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, expect, it } from "vitest";
import FormatChrome from "@/components/journal/FormatChrome";
import { JournalPrompt } from "@/components/journal/journal-prompt";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Harness({
  focused,
  onEditor,
}: {
  focused: boolean;
  onEditor: (editor: Editor) => void;
}) {
  const editor = useEditor({
    extensions: [StarterKit.configure({ underline: false }), Underline],
    content: "<p>Hello journal text</p>",
    immediatelyRender: true,
    onCreate: ({ editor: created }) => onEditor(created),
  });
  useEffect(() => {
    if (editor) onEditor(editor);
  }, [editor, onEditor]);
  if (!editor) return null;
  return createElement(
    "div",
    { className: "relative" },
    createElement(EditorContent, { editor }),
    createElement(FormatChrome, { editor, focused })
  );
}

function mount(focused: boolean) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root: Root = createRoot(host);
  let editor!: Editor;
  act(() => {
    root.render(
      createElement(Harness, {
        focused,
        onEditor: (created: Editor) => {
          editor = created;
        },
      })
    );
  });
  return {
    get editor() {
      return editor;
    },
    destroy() {
      act(() => root.unmount());
      if (editor && !editor.isDestroyed) editor.destroy();
      host.remove();
    },
  };
}

function chrome() {
  return document.querySelector("[data-format-chrome]");
}

describe("FormatChrome", () => {
  it("renders nothing while the editor is unfocused", () => {
    const view = mount(false);
    act(() => {
      view.editor.commands.setTextSelection({ from: 1, to: 6 });
    });
    expect(chrome()).toBeNull();
    view.destroy();
  });

  it("shows the Format pill only while text is selected", () => {
    const view = mount(true);
    expect(chrome()).toBeNull();

    act(() => {
      view.editor.commands.setTextSelection({ from: 1, to: 6 });
    });
    expect(chrome()?.getAttribute("data-format-chrome")).toBe("pill");
    expect(chrome()?.textContent).toContain("Format");
    expect(document.body.textContent).not.toContain("Aa");

    act(() => {
      view.editor.commands.setTextSelection(1);
    });
    expect(chrome()).toBeNull();
    view.destroy();
  });

  it("applies inline and block commands without taking focus on pointer down", () => {
    const view = mount(true);
    act(() => {
      view.editor.commands.setTextSelection({ from: 1, to: 6 });
    });
    const format = document.querySelector('[aria-label="Formatting"]');
    if (!(format instanceof HTMLButtonElement)) throw new Error("missing Format");
    act(() => {
      format.click();
    });

    const bold = document.querySelector('[aria-label="Bold"]');
    if (!(bold instanceof HTMLButtonElement)) throw new Error("missing Bold");
    const pointer = new PointerEvent("pointerdown", { bubbles: true, cancelable: true });
    bold.dispatchEvent(pointer);
    expect(pointer.defaultPrevented).toBe(true);

    for (const label of ["Bold", "Italic", "Underline", "Strikethrough"] as const) {
      const button = document.querySelector(`[aria-label="${label}"]`);
      if (!(button instanceof HTMLButtonElement)) throw new Error(`missing ${label}`);
      act(() => {
        button.click();
      });
    }
    expect(view.editor.isActive("bold")).toBe(true);
    expect(view.editor.isActive("italic")).toBe(true);
    expect(view.editor.isActive("underline")).toBe(true);
    expect(view.editor.isActive("strike")).toBe(true);

    const heading = Array.from(document.querySelectorAll('[role="option"]')).find(
      (option) => option.textContent?.includes("Heading 1")
    );
    if (!(heading instanceof HTMLButtonElement)) throw new Error("missing heading");
    act(() => {
      heading.click();
    });
    expect(view.editor.isActive("heading", { level: 1 })).toBe(true);
    view.destroy();
  });

  it("links the selection from the format panel", () => {
    const view = mount(true);
    act(() => {
      view.editor.commands.setTextSelection({ from: 1, to: 6 });
    });
    const format = document.querySelector('[aria-label="Formatting"]');
    if (!(format instanceof HTMLButtonElement)) throw new Error("missing Format");
    act(() => {
      format.click();
    });

    const link = document.querySelector('[aria-label="Link"]');
    if (!(link instanceof HTMLButtonElement)) throw new Error("missing Link");
    act(() => {
      link.click();
    });

    const input = document.querySelector('[aria-label="Link URL"]');
    if (!(input instanceof HTMLInputElement)) throw new Error("missing link field");
    const value = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    const form = input.closest("form");
    if (!(form instanceof HTMLFormElement)) throw new Error("missing link form");
    act(() => {
      value?.set?.call(input, "https://example.com/notes");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    act(() => {
      form.requestSubmit();
    });

    expect(view.editor.getText()).toBe("Hello journal text");
    expect(view.editor.isActive("link")).toBe(true);
    expect(view.editor.getAttributes("link").href).toBe("https://example.com/notes");
    expect(document.querySelector('[aria-label="Link URL"]')).toBeNull();
    view.destroy();
  });

  it("stays hidden when a writing prompt is selected", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    let editor!: Editor;
    function PromptHarness() {
      const current = useEditor({
        extensions: [StarterKit.configure({ underline: false }), Underline, JournalPrompt],
        content: {
          type: "doc",
          content: [
            { type: "journalPrompt", attrs: { text: "What are you noticing?" } },
            { type: "paragraph", content: [{ type: "text", text: "Hello journal text" }] },
          ],
        },
        immediatelyRender: true,
        onCreate: ({ editor: created }) => {
          editor = created;
        },
      });
      useEffect(() => {
        if (current) editor = current;
      }, [current]);
      if (!current) return null;
      return createElement(
        "div",
        { className: "relative" },
        createElement(EditorContent, { editor: current }),
        createElement(FormatChrome, { editor: current, focused: true })
      );
    }
    act(() => {
      root.render(createElement(PromptHarness));
    });
    act(() => {
      editor.view.dispatch(
        editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 0))
      );
    });
    expect(chrome()).toBeNull();

    act(() => {
      editor.commands.setTextSelection({ from: 3, to: 8 });
    });
    expect(chrome()?.getAttribute("data-format-chrome")).toBe("pill");

    act(() => root.unmount());
    if (editor && !editor.isDestroyed) editor.destroy();
    host.remove();
  });
});
