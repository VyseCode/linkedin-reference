import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { listMessages, markConversationRead, sendMessage } from "@/lib/services/message-service";
import { createMessageSchema } from "@/lib/domain/validation";
import { clampLimit } from "@/lib/pagination";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const { id } = await ctx.params;
    const url = new URL(req.url);
    const limit = clampLimit(url.searchParams.get("limit"), 100, 200);
    const messages = await listMessages(user.id, id, limit);
    await markConversationRead(user.id, id);
    return ok({ messages });
  });
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = createMessageSchema.parse(await req.json().catch(() => ({})));
    const message = await sendMessage(user.id, id, body.content, body.clientMutationId);
    return ok({ message }, 201);
  });
}
