import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { applyToJob } from "@/lib/services/job-service";
import { jobApplySchema } from "@/lib/domain/validation";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = jobApplySchema.parse(await req.json().catch(() => ({})));
    const result = await applyToJob(user.id, id, body.coverNote);
    return ok(result, 201);
  });
}
