import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { getSessionUser } from "@/lib/auth";
import { searchAll } from "@/lib/services/search-service";
import { searchQuerySchema } from "@/lib/domain/validation";
import { clampLimit } from "@/lib/pagination";

export async function GET(req: Request) {
  return handle(async () => {
    await connectDB();
    const session = await getSessionUser();
    const url = new URL(req.url);
    const q = searchQuerySchema.parse({
      q: url.searchParams.get("q") ?? "",
      type: url.searchParams.get("type") ?? "all",
      limit: url.searchParams.get("limit") ?? undefined,
    });
    const limit = clampLimit(q.limit, 10, 50);
    const results = await searchAll(session?.id ?? null, q.q, q.type, limit);
    return ok({ results, query: q.q, type: q.type });
  });
}
