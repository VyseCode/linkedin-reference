import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { getSessionUser, requireUser } from "@/lib/auth";
import { deletePost, getPost, recordView } from "@/lib/services/post-service";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const { id } = await ctx.params;
    const session = await getSessionUser();
    const post = await getPost(session?.id ?? null, id);
    if (session && session.id !== post.authorId) {
      await recordView(session.id, id);
    }
    return ok({ post });
  });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const { id } = await ctx.params;
    await deletePost(user.id, id);
    return ok({ deleted: true });
  });
}
