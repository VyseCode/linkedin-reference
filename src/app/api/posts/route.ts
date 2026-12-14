import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { createPost, listFeed } from "@/lib/services/post-service";
import { createPostSchema } from "@/lib/domain/validation";
import { clampLimit } from "@/lib/pagination";

export async function GET(req: Request) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const url = new URL(req.url);
    const limit = clampLimit(url.searchParams.get("limit"));
    const cursor = url.searchParams.get("cursor");
    const authorId = url.searchParams.get("authorId");
    const { posts, nextCursor } = await listFeed(user.id, { limit, cursor, authorId });
    return ok({ posts, nextCursor });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const body = createPostSchema.parse(await req.json().catch(() => ({})));
    const post = await createPost(user.id, body);
    return ok({ post }, 201);
  });
}
