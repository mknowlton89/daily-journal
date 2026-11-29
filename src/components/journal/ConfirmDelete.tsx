"use client";

import { useEffect } from "react";

export default function ConfirmDelete({
  title,
  body,
  confirmLabel,
  busy,
  onCancel,
  onConfirm,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) onCancel();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, onCancel]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 px-4"
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        className="w-full max-w-sm rounded-2xl border border-black/10 bg-[#f6f4f0] p-6 text-[#1c1916] shadow-2xl dark:border-white/10 dark:bg-[#242422] dark:text-[#f3efe6]"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="confirm-delete-title" className="text-lg font-medium">
          {title}
        </h2>
        <p className="mt-3 text-sm leading-6 text-[#7c776f] dark:text-[#c8c2b8]">
          {body}
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            className="rounded-full border border-black/10 px-5 py-2.5 text-sm hover:bg-black/5 disabled:opacity-40 dark:border-white/10 dark:hover:bg-white/5"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className="rounded-full bg-[#8f3d36] px-5 py-2.5 text-sm text-white hover:bg-[#a3473e] disabled:opacity-40"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? "Deleting…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
