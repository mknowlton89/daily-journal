"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import ConfirmDelete from "./ConfirmDelete";

export default function EntryMenu({ onDelete }: { onDelete: () => Promise<boolean> }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    const deleted = await onDelete();
    setBusy(false);
    if (deleted) setConfirming(false);
  }

  return (
    <>
      <button
        type="button"
        aria-label="Delete entry"
        className="cursor-pointer rounded-full p-1 text-[#8f3d36] outline-none hover:bg-[#8f3d36]/10 focus-visible:ring-2 focus-visible:ring-[#d4b483]"
        onClick={() => setConfirming(true)}
      >
        <Trash2 className="size-4" />
      </button>
      {confirming && (
        <ConfirmDelete
          title="Delete this entry?"
          body="This removes the writing for this day. This can’t be undone."
          confirmLabel="Delete entry"
          busy={busy}
          onCancel={() => {
            if (!busy) setConfirming(false);
          }}
          onConfirm={() => {
            void confirm();
          }}
        />
      )}
    </>
  );
}
