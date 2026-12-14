import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { getSessionUser } from "@/lib/auth";
import { getJob } from "@/lib/services/job-service";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const { id } = await ctx.params;
    const session = await getSessionUser();
    const job = await getJob(session?.id ?? null, id);
    return ok({ job });
  });
}
