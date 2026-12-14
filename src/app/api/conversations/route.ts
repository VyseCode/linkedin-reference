import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { getOrCreateConversation, listConversations } from "@/lib/services/message-service";
import { z } from "zod";

const createConvSchema = z.object({ otherUserId: z.string().regex(/^[a-f\d]{24}$/i) }).strict();

export async function GET() {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const conversations = await listConversations(user.id);
    return ok({ conversations });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const body = createConvSchema.parse(await req.json().catch(() => ({})));
    const conversationId = await getOrCreateConversation(user.id, body.otherUserId);
    return ok({ conversationId }, 201);
  });
}
