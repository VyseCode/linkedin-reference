import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { endorseSkill } from "@/lib/services/profile-service";
import { endorseSchema } from "@/lib/domain/validation";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = endorseSchema.parse(await req.json().catch(() => ({})));
    const result = await endorseSkill(user.id, id, body.skillName);
    return ok(result);
  });
}
