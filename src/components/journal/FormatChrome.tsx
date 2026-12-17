"use client";

import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/core";
import { NodeSelection, type Selection } from "@tiptap/pm/state";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { placePopover } from "@/lib/caret-anchor";
import { cn } from "@/lib/utils";
import { JOURNAL_PROMPT } from "./journal-prompt";
import LinkComposer from "./LinkComposer";
import {
  applyLinkToSelection,
  removeLink,
} from "./link-format";
import {
  TEXT_STYLES,
  applyBlockStyle,
  currentTextStyle,
  toggleInlineStyle,
} from "./format-commands";

const MARKS = [
  { mark: "bold", label: "Bold", glyph: "B", className: "font-semibold" },
  { mark: "italic", label: "Italic", glyph: "I", className: "italic" },
  { mark: "underline", label: "Underline", glyph: "U", className: "underline" },
  { mark: "strike", label: "Strikethrough", glyph: "S", className: "line-through" },
] as const;

const surfaceClass =
  "border border-black/10 bg-white text-[#1c1916] shadow-[0_10px_30px_rgba(0,0,0,0.12)] dark:border-white/10 dark:bg-[#2a2a28] dark:text-[#f3efe6]";

function keepFocus(event: { preventDefault: () => void }) {
  event.preventDefault();
}

/** A selected writing prompt is not text, so the format pill stays hidden. */
export function selectionShowsFormat(selection: Selection) {
  if (selection.empty) return false;
  if (selection instanceof NodeSelection && selection.node.type.name === JOURNAL_PROMPT) {
    return false;
  }
  return true;
}

export default function FormatChrome({
  editor,
  focused,
  suppressed = false,
}: {
  editor: Editor;
  focused: boolean;
  suppressed?: boolean;
}) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [, setFrame] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const hideFormat = !selectionShowsFormat(editor.state.selection);

  useEffect(() => {
    const refresh = () => {
      if (!selectionShowsFormat(editor.state.selection)) {
        setPanelOpen(false);
        setLinkOpen(false);
      }
      setFrame((frame) => frame + 1);
    };
    editor.on("selectionUpdate", refresh);
    editor.on("transaction", refresh);
    window.visualViewport?.addEventListener("resize", refresh);
    return () => {
      editor.off("selectionUpdate", refresh);
      editor.off("transaction", refresh);
      window.visualViewport?.removeEventListener("resize", refresh);
    };
  }, [editor]);

  useEffect(() => {
    if (!focused) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setPanelOpen(false);
        setLinkOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const shortcut =
        (event.metaKey || event.ctrlKey) &&
        event.shiftKey &&
        event.key.toLowerCase() === "f";
      if (shortcut && selectionShowsFormat(editor.state.selection)) {
        event.preventDefault();
        setPanelOpen(true);
        return;
      }
      const linkShortcut =
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === "k";
      if (linkShortcut && selectionShowsFormat(editor.state.selection)) {
        event.preventDefault();
        setPanelOpen(true);
        setLinkOpen(true);
        return;
      }
      if (event.key !== "Escape" || !panelOpen) return;
      event.preventDefault();
      setPanelOpen(false);
      setLinkOpen(false);
      editor.commands.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [focused, panelOpen, editor]);

  if (!focused || suppressed || hideFormat) return null;

  const style = currentTextStyle(editor);
  const menuWidth = !panelOpen ? 112 : linkOpen ? 240 : 208;
  const placement = selectionPlacement(editor, menuWidth);

  return (
    <div
      ref={rootRef}
      data-format-chrome={panelOpen ? "panel" : "pill"}
      className="absolute z-30 overflow-y-auto"
      style={{
        top: placement.top,
        bottom: placement.bottom,
        left: placement.left,
        maxHeight: placement.maxHeight,
      }}
    >
      {panelOpen ? (
        <FormatPanel
          editor={editor}
          style={style}
          linkOpen={linkOpen}
          onToggleLink={() => setLinkOpen((open) => !open)}
          onCloseLink={() => setLinkOpen(false)}
          onClose={() => {
            setPanelOpen(false);
            setLinkOpen(false);
            editor.commands.focus();
          }}
        />
      ) : (
        <button
          type="button"
          data-format-focus
          aria-label="Formatting"
          aria-expanded={false}
          onPointerDown={keepFocus}
          onClick={() => setPanelOpen(true)}
          className={cn(
            surfaceClass,
            "flex min-h-11 cursor-pointer items-center gap-1 rounded-full px-3 text-sm"
          )}
        >
          Format
          <ChevronDownIcon className="size-4 opacity-60" />
        </button>
      )}
    </div>
  );
}

function FormatPanel({
  editor,
  style,
  linkOpen,
  onToggleLink,
  onCloseLink,
  onClose,
}: {
  editor: Editor;
  style: string;
  linkOpen: boolean;
  onToggleLink: () => void;
  onCloseLink: () => void;
  onClose: () => void;
}) {
  const linked = editor.isActive("link");
  const currentHref = linked ? String(editor.getAttributes("link").href ?? "") : "";

  return (
    <div
      role="region"
      aria-label="Formatting"
      className={cn(surfaceClass, linkOpen ? "w-60" : "w-52", "rounded-xl p-1")}
    >
      <BlockTypeList editor={editor} style={style} onPick={onClose} />
      <div className="mx-2 my-1 h-px bg-black/10 dark:bg-white/15" />
      <button
        type="button"
        aria-label="Link"
        aria-expanded={linkOpen}
        aria-pressed={linked}
        onPointerDown={keepFocus}
        onClick={onToggleLink}
        className={cn(
          "flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10",
          linked && "bg-black/5 dark:bg-white/10"
        )}
      >
        <CheckIcon className={cn("size-4", linked ? "opacity-100" : "opacity-0")} />
        Link
      </button>
      {linkOpen && (
        <LinkComposer
          key={currentHref}
          initialValue={currentHref}
          submitLabel="Apply"
          onSubmit={(raw) => {
            const applied = applyLinkToSelection(editor, raw);
            if (applied) onCloseLink();
            return applied;
          }}
          onRemove={
            linked
              ? () => {
                  removeLink(editor);
                  onCloseLink();
                }
              : undefined
          }
          onCancel={() => {
            onCloseLink();
            editor.commands.focus();
          }}
        />
      )}
      <div className="flex items-center justify-between px-1">
        {MARKS.map((item) => (
          <MarkButton key={item.mark} editor={editor} {...item} />
        ))}
      </div>
    </div>
  );
}

function BlockTypeList({
  editor,
  style,
  onPick,
}: {
  editor: Editor;
  style: string;
  onPick: () => void;
}) {
  return (
    <div role="listbox" aria-label="Block type" className="max-h-72 overflow-auto">
      {TEXT_STYLES.map((item) => {
        const selected = item.value === style;
        return (
          <button
            key={item.value}
            type="button"
            role="option"
            aria-selected={selected}
            onPointerDown={keepFocus}
            onClick={() => {
              applyBlockStyle(editor, item.value);
              onPick();
            }}
            className={cn(
              "flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-black/5 dark:hover:bg-white/10",
              selected && "bg-black/5 dark:bg-white/10"
            )}
          >
            <CheckIcon className={cn("size-4", selected ? "opacity-100" : "opacity-0")} />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

function MarkButton({
  editor,
  mark,
  label,
  glyph,
  className,
}: {
  editor: Editor;
  mark: (typeof MARKS)[number]["mark"];
  label: string;
  glyph: string;
  className: string;
}) {
  const pressed = editor.isActive(mark);
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onPointerDown={keepFocus}
      onClick={() => toggleInlineStyle(editor, mark)}
      className={cn(
        "flex size-11 cursor-pointer items-center justify-center rounded-full text-sm",
        pressed ? "text-inherit" : "text-[#8a847a]",
        className
      )}
    >
      {glyph}
    </button>
  );
}

function selectionPlacement(editor: Editor, menuWidth: number) {
  try {
    const start = editor.view.coordsAtPos(editor.state.selection.from);
    const end = editor.view.coordsAtPos(editor.state.selection.to);
    return placePopover(
      {
        dom: editor.view.dom,
        coordsAtPos: () => ({
          top: Math.min(start.top, end.top),
          bottom: Math.max(start.bottom, end.bottom),
          left: Math.min(start.left, end.left),
        }),
      },
      0,
      menuWidth
    );
  } catch {
    return { top: 8, left: 8, maxHeight: 240 };
  }
}
