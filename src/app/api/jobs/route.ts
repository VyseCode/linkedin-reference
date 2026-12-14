import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { getSessionUser } from "@/lib/auth";
import { listJobs } from "@/lib/services/job-service";
import { jobListQuerySchema } from "@/lib/domain/validation";
import { clampLimit } from "@/lib/pagination";

export async function GET(req: Request) {
  return handle(async () => {
    await connectDB();
    const session = await getSessionUser();
    const url = new URL(req.url);
    const q = jobListQuerySchema.parse({
      q: url.searchParams.get("q") ?? undefined,
      workplace: url.searchParams.get("workplace") ?? undefined,
      type: url.searchParams.get("type") ?? undefined,
      companyId: url.searchParams.get("companyId") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
      cursor: url.searchParams.get("cursor") ?? undefined,
    });
    const limit = clampLimit(q.limit);
    const { jobs, nextCursor } = await listJobs(session?.id ?? null, {
      q: q.q,
      workplace: q.workplace,
      type: q.type,
      companyId: q.companyId,
      limit,
      cursor: q.cursor ?? null,
    });
    return ok({ jobs, nextCursor });
  });
}
