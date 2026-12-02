"use client";

import { FormEvent, useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { PROFILE_NAME_MAX_LENGTH } from "@/lib/auth-input";
import AccountMenu from "./AccountMenu";
import { PlanSection } from "./billing";
import JournalBack from "./JournalBack";
import { holdScrollPosition } from "./hold-scroll";
import {
  journalColumnClass,
  journalGoldClass,
  journalHeaderClass,
  journalMutedClass,
  journalShellClass,
} from "./shell";

type AccountTheme = "light" | "dark" | "system";

type Account = {
  name: string;
  email: string;
  theme: AccountTheme | null;
};

const THEMES: { value: AccountTheme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

const NAME_TOO_LONG = "Names can be up to 32 characters.";

const cardClass =
  "rounded-2xl border border-black/10 bg-white/80 p-5 shadow-sm dark:border-white/10 dark:bg-[#1c1c1a]";

const inputClass =
  "w-full rounded-lg border border-black/10 bg-[#f6f4f0] px-4 py-3 text-base outline-none focus:border-black/20 dark:border-white/10 dark:bg-[#141412] dark:focus:border-white/20";

const idleButtonClass =
  "rounded-full bg-black/5 px-5 py-2.5 text-sm text-[#1c1916]/45 dark:bg-[#2c2c2a] dark:text-[#f3efe6]/55";

const activeButtonClass =
  "rounded-full bg-[#f3efe6] px-5 py-2.5 text-sm font-medium text-[#1c1916] hover:bg-white";

const outlineButtonClass =
  "rounded-full border border-black/15 px-5 py-2.5 text-sm hover:bg-black/5 disabled:opacity-50 dark:border-white/15 dark:hover:bg-white/5";

function collapseName(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export default function ProfilePage() {
  const router = useRouter();
  const { update } = useSession();
  const { setTheme, theme: activeTheme } = useTheme();
  const [account, setAccount] = useState<Account | null>(null);
  const [name, setName] = useState("");
  const [theme, setThemeChoice] = useState<AccountTheme | null>(null);
  const [loadError, setLoadError] = useState("");
  const [nameMessage, setNameMessage] = useState("");
  const [themeMessage, setThemeMessage] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const [deleteMessage, setDeleteMessage] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/account")
      .then(async (response) => {
        if (!response.ok) throw new Error();
        return (await response.json()) as Account;
      })
      .then((next) => {
        if (cancelled) return;
        setAccount(next);
        setName(next.name);
        setThemeChoice(next.theme);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Your profile could not be loaded.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!confirmingDelete) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !deleting) setConfirmingDelete(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmingDelete, deleting]);

  const normalizedName = collapseName(name);
  const nameTooLong = normalizedName.length > PROFILE_NAME_MAX_LENGTH;
  const nameDirty = account != null && normalizedName !== account.name;
  const nameError = nameTooLong ? NAME_TOO_LONG : nameMessage;
  const emailMatches =
    account != null &&
    confirmation.trim().toLowerCase() === account.email.trim().toLowerCase();

  async function saveAccount(changes: { name?: string; theme?: AccountTheme }) {
    const response = await fetch("/api/auth/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    const body = (await response.json().catch(() => null)) as
      | (Account & { message?: string })
      | null;
    if (!response.ok || !body || typeof body.name !== "string") {
      throw new Error(body?.message || "That change could not be saved.");
    }
    setAccount(body);
    await update({
      name: body.name,
      theme: body.theme ?? undefined,
    });
    return body;
  }

  async function onSaveName(event: FormEvent) {
    event.preventDefault();
    if (!nameDirty || nameTooLong) return;
    if (!normalizedName) {
      setNameMessage("Enter a name.");
      return;
    }
    setSavingName(true);
    setNameMessage("");
    try {
      const saved = await saveAccount({ name: normalizedName });
      setName(saved.name);
    } catch (error) {
      setNameMessage(error instanceof Error ? error.message : "That change could not be saved.");
    } finally {
      setSavingName(false);
    }
  }

  async function onChooseTheme(next: AccountTheme) {
    const previous = theme;
    const previousActive = activeTheme;
    setThemeChoice(next);
    setTheme(next);
    setSavingTheme(true);
    setThemeMessage("");
    try {
      const saved = await saveAccount({ theme: next });
      setThemeChoice(saved.theme ?? next);
    } catch (error) {
      setThemeChoice(previous);
      if (previousActive) setTheme(previousActive);
      setThemeMessage(error instanceof Error ? error.message : "That change could not be saved.");
    } finally {
      setSavingTheme(false);
    }
  }

  async function onExport() {
    setExporting(true);
    setExportMessage("");
    try {
      const response = await fetch("/api/auth/account/export");
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "journal.txt";
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setExportMessage("The journal could not be downloaded.");
    } finally {
      setExporting(false);
    }
  }

  function openDelete() {
    setConfirmation("");
    setDeleteMessage("");
    setConfirmingDelete(true);
  }

  async function onDelete(event: FormEvent) {
    event.preventDefault();
    if (!emailMatches) return;
    setDeleting(true);
    setDeleteMessage("");
    try {
      const response = await fetch("/api/auth/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: confirmation }),
      });
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      if (!response.ok) {
        throw new Error(body?.message || "The account could not be deleted.");
      }
      await signOut({ redirect: false });
      router.push("/login");
    } catch (error) {
      setDeleteMessage(error instanceof Error ? error.message : "The account could not be deleted.");
      setDeleting(false);
    }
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

      <div className={`${journalColumnClass} pb-20`}>
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="font-journal mt-10 text-5xl">Profile</h1>
          {account?.email && <p className={`${journalMutedClass} mt-2 text-sm`}>{account.email}</p>}
          {loadError && <p className="mt-6 text-sm text-red-400">{loadError}</p>}

          <form className={`${cardClass} mt-8`} onSubmit={onSaveName}>
            <h2 className="text-base font-medium">Name</h2>
            <p className={`${journalMutedClass} mt-1 text-sm`}>How you&apos;re greeted in your journal.</p>
            <input
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setNameMessage("");
              }}
              autoComplete="name"
              aria-invalid={nameTooLong}
              aria-describedby={nameError ? "name-error" : undefined}
              className={`${inputClass} mt-4 ${nameTooLong ? "border-red-400 ring-1 ring-red-400/70 focus:border-red-400" : ""}`}
              disabled={!account}
            />
            <div
              className={`mt-4 flex flex-col gap-3 sm:flex-row sm:items-center ${nameError ? "sm:justify-between" : "sm:justify-end"}`}
            >
              {nameError && (
                <p id="name-error" className="text-sm text-red-400">
                  {nameError}
                </p>
              )}
              <button
                type="submit"
                className={`w-full sm:w-auto ${nameDirty ? activeButtonClass : idleButtonClass}`}
                disabled={!account || !nameDirty || savingName}
              >
                {savingName ? "Saving…" : "Save"}
              </button>
            </div>
          </form>

          <section className={`${cardClass} mt-4`}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-medium">Theme</h2>
                <p className={`${journalMutedClass} mt-1 text-sm`}>
                  Choose how the journal looks. Saves automatically.
                </p>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Theme">
                {THEMES.map((option) => {
                  const selected = (theme ?? "system") === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      disabled={!account || savingTheme}
                      onClick={() => onChooseTheme(option.value)}
                      className={
                        selected
                          ? "rounded-full bg-[#f3efe6] px-4 py-2 text-sm text-[#1c1916]"
                          : "rounded-full border border-black/10 px-4 py-2 text-sm dark:border-white/15"
                      }
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
            {themeMessage && <p className="mt-3 text-sm text-red-400">{themeMessage}</p>}
          </section>

          <PlanSection />

          <section className={`${cardClass} mt-4`}>
            <h2 className="text-base font-medium">Export</h2>
            <p className={`${journalMutedClass} mt-1 text-sm leading-6`}>
              Download every entry as a text file. The file is the writing itself, one day after another.
            </p>
            <div className="mt-5 flex flex-col gap-3 border-t border-black/10 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
              <p className={`${journalMutedClass} text-sm`}>One plain-text file, all entries.</p>
              <button
                type="button"
                className={`${outlineButtonClass} w-full sm:w-auto`}
                onClick={onExport}
                disabled={exporting}
              >
                {exporting ? "Preparing…" : "Download journal"}
              </button>
            </div>
            {exportMessage && <p className="mt-3 text-sm text-red-400">{exportMessage}</p>}
          </section>

          <section className="mt-4 rounded-2xl border border-red-400/40 bg-white/80 p-5 dark:bg-[#1c1c1a]">
            <h2 className="text-base font-medium text-red-400">Delete account</h2>
            <p className={`${journalMutedClass} mt-1 text-sm leading-6`}>
              Permanently removes your account, every entry, and your prompts. This can&apos;t be undone.
            </p>
            <div className="mt-5 flex flex-col gap-3 border-t border-red-400/30 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className={`${journalMutedClass} text-sm`}>
                Want a copy first? Export your journal above.
              </p>
              <button
                type="button"
                className="w-full rounded-full bg-[#8f3d36] px-5 py-2.5 text-sm text-white hover:bg-[#a3473e] sm:w-auto"
                onClick={openDelete}
                disabled={!account}
              >
                Delete account
              </button>
            </div>
          </section>
        </div>
      </div>

      {confirmingDelete && account && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 px-4"
          onClick={() => {
            if (!deleting) setConfirmingDelete(false);
          }}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#242422] p-6 text-[#f3efe6] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
            onSubmit={onDelete}
          >
            <h2 id="delete-account-title" className="text-lg font-medium">
              Delete account?
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#c8c2b8]">
              This permanently removes your account, every entry, and your prompts. This can&apos;t be undone.
            </p>
            <p className="mt-4 text-sm">
              Want a copy first?{" "}
              <button
                type="button"
                className={`${journalGoldClass} underline-offset-2 hover:underline`}
                onClick={onExport}
                disabled={exporting}
              >
                Download your journal.
              </button>
            </p>
            <p className="mt-5 text-sm">
              Type <span className="font-semibold">{account.email}</span> to confirm.
            </p>
            <input
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="off"
              autoFocus
              className={`${inputClass} mt-3 dark:bg-[#1a1a18]`}
              disabled={deleting}
            />
            {deleteMessage && <p className="mt-3 text-sm text-red-400">{deleteMessage}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                className={outlineButtonClass}
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#8f3d36] px-5 py-2.5 text-sm text-white hover:bg-[#a3473e] disabled:opacity-40"
                disabled={!emailMatches || deleting}
              >
                {deleting ? "Deleting…" : "Delete account"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
