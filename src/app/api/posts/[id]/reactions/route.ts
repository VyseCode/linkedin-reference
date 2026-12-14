import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { reactToPost } from "@/lib/services/post-service";
import { reactionSchema } from "@/lib/domain/validation";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = reactionSchema.parse(await req.json().catch(() => ({})));
    const post = await reactToPost(user.id, id, body.type);
    return ok({ post });
  });
}
