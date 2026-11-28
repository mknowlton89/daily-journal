import type { Session } from "next-auth";
import { listExportEntries } from "@/app/lib/models/EntryModel";
import { getUserById } from "@/app/lib/models/UserModel";
import { formatEntryDateKey } from "@/lib/dates";
import { renderJournalText } from "@/lib/journal-export";
import { trackProduct } from "@/lib/telemetry";
import { withAuthAndDB } from "@/lib/with-auth-and-db";

export const GET = withAuthAndDB(async (session: Session) => {
  const userId = session.user?.userId;
  if (!userId) return Response.json({ message: "Unauthorized" }, { status: 401 });

  const [user, entries] = await Promise.all([
    getUserById(userId),
    listExportEntries(userId),
  ]);

  const text = renderJournalText({
    name: user?.name,
    exportedOn: formatEntryDateKey(new Date()),
    entries,
  });
  await trackProduct(userId, [
    { name: "journal_exported", properties: { days: entries.length } },
  ]);

  return new Response(text, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": 'attachment; filename="journal.txt"',
      "Cache-Control": "no-store",
    },
  });
});
