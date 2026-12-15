"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { mutate } from "swr";
import { Search } from "lucide-react";
import { EntrySummary, StoredEntry } from "@/app/lib/types/Entry/entries";
import {
  formatMonthHeading,
  formatWeekday,
  hrefForEntryDate,
  parseEntryDateKey,
} from "@/lib/dates";
import { buildPreview, extractPlainText, highlightParts, type RichTextNode } from "@/lib/entry-text";
import { useApi } from "@/lib/hooks/useApi";
import AccountMenu from "./AccountMenu";
import ConfirmDelete from "./ConfirmDelete";
import JournalBack from "./JournalBack";
import { holdScrollPosition } from "./hold-scroll";
import { useClientToday } from "./use-client-today";
import {
  journalColumnClass,
  journalGoldClass,
  journalHeaderClass,
  journalMutedClass,
  journalShellClass,
} from "./shell";

export default function EntriesIndex() {
  const today = useClientToday();
  const [query, setQuery] = useState("");
  const [deferred, setDeferred] = useState("");
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    const timeout = setTimeout(() => setDeferred(query.trim()), 200);
    return () => clearTimeout(timeout);
  }, [query]);

  const { data, error, isLoading, mutate: mutateEntries } = useApi<StoredEntry[]>(
    "/api/auth/entries"
  );
  const rows = (data ?? []).map((entry) => ({
    entry,
    text: extractPlainText(entry.content as RichTextNode),
  }));

  const visible = rows.filter((row) => {
    if (!deferred) return true;
    return row.text.toLowerCase().includes(deferred.toLowerCase());
  });
  const summaries: EntrySummary[] = visible.map((row) => ({
    id: row.entry.id,
    entryDate: row.entry.entryDate,
    dateUpdated: String(row.entry.dateUpdated ?? ""),
    preview: buildPreview(row.text, deferred || undefined),
  }));

  const groups: { label: string; entries: EntrySummary[] }[] = [];
  for (const entry of summaries) {
    const label = formatMonthHeading(entry.entryDate);
    const last = groups[groups.length - 1];
    if (!last || last.label !== label) {
      groups.push({ label, entries: [entry] });
    } else {
      last.entries.push(entry);
    }
  }

  const visibleIds = summaries.map((entry) => entry.id);
  const selectedCount = selected.size;
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));

  function toggleSelected(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleVisible() {
    setSelected((current) => {
      const next = new Set(current);
      if (allVisibleSelected) {
        for (const id of visibleIds) next.delete(id);
      } else {
        for (const id of visibleIds) next.add(id);
      }
      return next;
    });
  }

  function stopSelecting() {
    setSelecting(false);
    setSelected(new Set());
    setConfirming(false);
    setDeleteError("");
  }

  async function deleteSelected() {
    setDeleting(true);
    setDeleteError("");
    const res = await fetch("/api/auth/entries", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [...selected] }),
    });
    setDeleting(false);
    if (!res.ok) {
      setDeleteError("Couldn’t delete those entries.");
      return;
    }
    setConfirming(false);
    setSelected(new Set());
    setSelecting(false);
    await mutateEntries();
    void mutate(
      (key) => typeof key === "string" && key.startsWith("/api/auth/entries/day"),
      undefined,
      { revalidate: true }
    );
  }

  return (
    <div className={journalShellClass}>
      <header
        className={`${journalHeaderClass} flex items-center justify-between`}
        onPointerDown={holdScrollPosition}
      >
        <JournalBack />
        <AccountMenu />
      </header>
      <div className={`${journalColumnClass} pb-16`}>
        <h1 className="font-journal mt-8 text-5xl">All entries</h1>

        <label className="relative mt-8 block">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[#8a847a]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search entries"
            aria-label="Search entries"
            className="w-full min-w-0 rounded-xl border border-black/5 bg-white/80 py-3 pr-4 pl-11 text-base outline-none placeholder:text-[#8a847a] focus:border-black/10 dark:border-white/5 dark:bg-[#1c1c1a] dark:focus:border-white/10"
          />
        </label>

        {deferred && data && (
          <p className={`${journalMutedClass} mt-4 text-sm`}>
            {summaries.length === 0
              ? `No entries match “${deferred}”`
              : `${summaries.length} ${summaries.length === 1 ? "entry" : "entries"} match “${deferred}”`}
          </p>
        )}

        {isLoading ? (
          <p className={`${journalMutedClass} mt-8 text-sm`}>Loading…</p>
        ) : error ? (
          <p className={`${journalMutedClass} mt-8 text-sm`}>
            Couldn’t load entries.
          </p>
        ) : summaries.length === 0 && !deferred ? (
          <p className={`${journalMutedClass} mt-8 text-sm`}>No entries yet.</p>
        ) : (
          <div className="mt-8">
            {(rows.length > 0 || selecting) && (
              <div className="mb-6 flex items-center justify-between gap-3">
                {selecting ? (
                  <label className={`${journalMutedClass} flex cursor-pointer items-center gap-2 text-sm`}>
                    <input
                      type="checkbox"
                      className="size-4 cursor-pointer accent-[#9a7340]"
                      checked={allVisibleSelected}
                      onChange={toggleVisible}
                      aria-label="Select all visible entries"
                    />
                    {selectedCount === 0
                      ? "Select All"
                      : `${selectedCount} selected`}
                  </label>
                ) : (
                  <button
                    type="button"
                    className={`${journalMutedClass} cursor-pointer text-sm hover:text-[#1c1916] dark:hover:text-[#f3efe6]`}
                    onClick={() => setSelecting(true)}
                  >
                    Select
                  </button>
                )}
                {selecting && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      className={`${journalMutedClass} cursor-pointer text-sm hover:text-[#1c1916] dark:hover:text-[#f3efe6]`}
                      onClick={stopSelecting}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="cursor-pointer rounded-full bg-[#8f3d36] px-4 py-2 text-sm text-white hover:bg-[#a3473e] disabled:opacity-40"
                      disabled={selectedCount === 0 || deleting}
                      onClick={() => setConfirming(true)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            )}
            {deleteError && (
              <p className="mb-4 text-sm text-red-400">{deleteError}</p>
            )}
            {groups.map((group) => (
              <section key={group.label} className="mt-8 first:mt-0">
                <div className="mb-1 flex items-center gap-3">
                  <h2
                    className={`${journalGoldClass} text-[11px] font-medium tracking-[0.16em]`}
                  >
                    {group.label}
                  </h2>
                  <span className="h-px flex-1 bg-black/10 dark:bg-white/10" />
                </div>
                <ul>
                  {group.entries.map((entry) => {
                    const href = today
                      ? hrefForEntryDate(entry.entryDate, today)
                      : `/day/${entry.entryDate}`;
                    const row = (
                      <>
                        {selecting && (
                          <input
                            type="checkbox"
                            readOnly
                            tabIndex={-1}
                            className="pointer-events-none mt-3 size-4 shrink-0 accent-[#9a7340]"
                            checked={selected.has(entry.id)}
                            aria-hidden
                          />
                        )}
                        <div className="w-12 shrink-0 text-center">
                          <div className="font-journal text-4xl leading-none [text-box-edge:cap] [text-box-trim:trim-start]">
                            {parseEntryDateKey(entry.entryDate).getDate()}
                          </div>
                          <div
                            className={`${journalMutedClass} mt-1 text-[10px] tracking-[0.14em]`}
                          >
                            {formatWeekday(entry.entryDate)}
                          </div>
                        </div>
                        <p className="text-[15px] leading-relaxed [text-box-edge:cap] [text-box-trim:trim-start]">
                          <HighlightedText text={entry.preview} query={deferred} />
                        </p>
                      </>
                    );
                    return (
                      <li
                        key={entry.id}
                        className="border-b border-black/10 dark:border-white/10"
                      >
                        {selecting ? (
                          <button
                            type="button"
                            className="flex w-full gap-4 py-4 text-left"
                            aria-pressed={selected.has(entry.id)}
                            onClick={() => toggleSelected(entry.id)}
                          >
                            {row}
                          </button>
                        ) : (
                          <Link href={href} className="flex gap-5 py-4">
                            {row}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
      {confirming && (
        <ConfirmDelete
          title={
            selectedCount === 1
              ? "Delete this entry?"
              : `Delete ${selectedCount} entries?`
          }
          body={
            selectedCount === 1
              ? "This removes the writing for this day. This can’t be undone."
              : "This removes the writing for these days. This can’t be undone."
          }
          confirmLabel={selectedCount === 1 ? "Delete entry" : "Delete entries"}
          busy={deleting}
          onCancel={() => {
            if (!deleting) setConfirming(false);
          }}
          onConfirm={() => {
            void deleteSelected();
          }}
        />
      )}
    </div>
  );
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  return highlightParts(text, query).map((part, index) =>
    part.match ? (
      <mark
        key={index}
        className="bg-transparent text-inherit underline decoration-2 underline-offset-[3px]"
      >
        {part.text}
      </mark>
    ) : (
      <span key={index}>{part.text}</span>
    )
  );
}
