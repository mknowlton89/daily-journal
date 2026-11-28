import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { isPageView } from "@/lib/page-view";
import { trackProduct } from "@/lib/telemetry";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { page?: unknown } | null;
  if (!isPageView(body?.page)) {
    return Response.json({ message: "Unknown page" }, { status: 400 });
  }

  const session = await getServerSession(authOptions);
  await trackProduct(session?.user?.userId, [
    { name: "page_view", properties: { page: body.page } },
  ]);
  return new Response(null, { status: 204 });
}
