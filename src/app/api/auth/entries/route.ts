import type { Session } from "next-auth";
import {
  createEntryForDate,
  dayHasText,
  deleteEntriesByIds,
  listEntries,
} from "@/app/lib/models/EntryModel";
import { isValidDateKey } from "@/lib/dates";
import { sanitizeEntryDocument } from "@/lib/entry-document";
import { extractPlainText } from "@/lib/entry-text";
import { readOnlyResponse } from "@/lib/journal-access";
import { trackProduct } from "@/lib/telemetry";
import { withAuthAndDB } from "@/lib/with-auth-and-db";

export const GET = withAuthAndDB(async (session: Session) => {
  const userId = session?.user?.userId;
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const entries = await listEntries(userId);
  return Response.json(entries, { status: 200 });
});

export const POST = withAuthAndDB(
  async (session: Session, request: Request) => {
    const userId = session?.user?.userId;
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const entryDate = typeof body?.entryDate === "string" ? body.entryDate : "";
    if (!isValidDateKey(entryDate)) {
      return Response.json(
        { error: "A valid entryDate (YYYY-MM-DD) is required" },
        { status: 400 }
      );
    }

    const content = sanitizeEntryDocument(body?.content);
    if (!content) {
      return Response.json(
        { error: "Entry content is invalid or too large" },
        { status: 400 }
      );
    }
    const blocked = await readOnlyResponse(userId);
    if (blocked) return blocked;

    const hadText = await dayHasText(userId, entryDate);
    const entry = await createEntryForDate(userId, entryDate, content);
    if (!hadText && extractPlainText(content).trim()) {
      await trackProduct(userId, [{ name: "entry_created" }]);
    }
    return Response.json(entry, { status: 201 });
  }
);

export const DELETE = withAuthAndDB(async (session: Session, request: Request) => {
  const userId = session?.user?.userId;
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { ids?: unknown } | null;
  const ids = entryIds(body?.ids);
  if (!ids) {
    return Response.json({ error: "Choose at least one entry" }, { status: 400 });
  }

  const deleted = await deleteEntriesByIds(userId, ids);
  if (deleted.deletedCount > 0) {
    await trackProduct(
      userId,
      Array.from({ length: deleted.deletedCount }, () => ({ name: "entry_deleted" as const }))
    );
  }
  return Response.json({ deleted: deleted.deletedCount });
});

function entryIds(value: unknown) {
  if (!Array.isArray(value)) return null;
  const ids = [
    ...new Set(
      value.filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 80)
    ),
  ];
  if (ids.length === 0 || ids.length > 400) return null;
  return ids;
}
