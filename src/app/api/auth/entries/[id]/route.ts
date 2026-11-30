import type { Session } from "next-auth";
import {
  deleteEntry,
  getEntryById,
  storedEntryHasText,
  updateEntry,
} from "@/app/lib/models/EntryModel";
import { sanitizeEntryDocument } from "@/lib/entry-document";
import { extractPlainText } from "@/lib/entry-text";
import { readOnlyResponse } from "@/lib/journal-access";
import { trackProduct } from "@/lib/telemetry";
import { withAuthAndDB } from "@/lib/with-auth-and-db";

export const GET = withAuthAndDB(
  async (
    session: Session,
    _request: Request,
    params: Promise<{ [key: string]: string }>
  ) => {
    const { id } = await params;

    if (!id) {
      return Response.json({ error: "Missing entry id" }, { status: 400 });
    }

    const userId = session?.user?.userId;
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const entry = await getEntryById(id, userId);
    return Response.json(entry, { status: 200 });
  }
);

export const PUT = withAuthAndDB(
  async (
    session: Session,
    request: Request,
    params: Promise<{ [key: string]: string }>
  ) => {
    const { id } = await params;
    const userId = session?.user?.userId;
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await request.json();
    const blocked = await readOnlyResponse(userId);
    if (blocked) return blocked;

    const content = sanitizeEntryDocument(body?.content);
    if (!content) {
      return Response.json(
        { error: "Entry content is invalid or too large" },
        { status: 400 }
      );
    }
    const hadText = await storedEntryHasText(id, userId);
    const entry = await updateEntry(id, userId, content);
    if (!entry) {
      return Response.json({ error: "Entry not found" }, { status: 404 });
    }
    if (!hadText && extractPlainText(content).trim()) {
      await trackProduct(userId, [{ name: "entry_created" }]);
    }
    return Response.json(entry, { status: 200 });
  }
);

export const DELETE = withAuthAndDB(
  async (
    session: Session,
    _request: Request,
    params: Promise<{ [key: string]: string }>
  ) => {
    const { id } = await params;
    const userId = session?.user?.userId;
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    const deleted = await deleteEntry(id, userId);
    if (deleted.deletedCount > 0) {
      await trackProduct(userId, [{ name: "entry_deleted" }]);
    }
    return Response.json({ status: 204 });
  }
);
