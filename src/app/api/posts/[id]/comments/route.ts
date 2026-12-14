import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { getSessionUser, requireUser } from "@/lib/auth";
import { createComment, listComments } from "@/lib/services/post-service";
import { createCommentSchema } from "@/lib/domain/validation";
import { clampLimit } from "@/lib/pagination";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const { id } = await ctx.params;
    const session = await getSessionUser();
    const url = new URL(req.url);
    const limit = clampLimit(url.searchParams.get("limit"), 100, 200);
    const comments = await listComments(session?.id ?? null, id, limit);
    return ok({ comments });
  });
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = createCommentSchema.parse(await req.json().catch(() => ({})));
    const comment = await createComment(user.id, id, body.content, body.parentId ?? null);
    return ok({ comment }, 201);
  });
}
