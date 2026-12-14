import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { toggleSavedJob } from "@/lib/services/job-service";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const { id } = await ctx.params;
    const result = await toggleSavedJob(user.id, id);
    return ok(result);
  });
}
