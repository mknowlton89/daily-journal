"use client";

import { useState } from "react";

export default function LinkComposer({
  initialValue = "",
  submitLabel,
  onSubmit,
  onRemove,
  onCancel,
}: {
  initialValue?: string;
  submitLabel: string;
  onSubmit: (raw: string) => boolean;
  onRemove?: () => void;
  onCancel?: () => void;
}) {
  const [value, setValue] = useState(initialValue);
  const [invalid, setInvalid] = useState(false);

  return (
    <form
      className="flex flex-col gap-1 px-1 pb-1"
      onSubmit={(event) => {
        event.preventDefault();
        if (!value.trim()) {
          if (onRemove) onRemove();
          else onCancel?.();
          return;
        }
        if (!onSubmit(value)) setInvalid(true);
      }}
    >
      <input
        autoFocus
        type="text"
        inputMode="url"
        aria-label="Link URL"
        aria-invalid={invalid}
        placeholder="https://"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setInvalid(false);
        }}
        onMouseDown={(event) => {
          event.preventDefault();
          event.currentTarget.focus();
        }}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          onCancel?.();
        }}
        className="h-9 w-full rounded-md border border-black/10 bg-transparent px-2 text-sm outline-none focus:border-[#9a7340] dark:border-white/15"
      />
      {invalid && (
        <p className="px-1 text-xs text-red-700 dark:text-red-300">Enter a valid URL.</p>
      )}
      <div className="flex items-center justify-end gap-1">
        {onRemove && (
          <button
            type="button"
            className="min-h-9 cursor-pointer px-2 text-sm text-[#8a847a]"
            onMouseDown={(event) => event.preventDefault()}
            onClick={onRemove}
          >
            Remove
          </button>
        )}
        <button
          type="submit"
          className="min-h-9 cursor-pointer rounded-full bg-[#1c1916] px-3 text-sm text-[#f3efe6] dark:bg-[#f3efe6] dark:text-[#1c1916]"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
