import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { respondInvitation } from "@/lib/services/connection-service";
import { z } from "zod";

const respondSchema = z.object({ action: z.enum(["accept", "decline"]) }).strict();

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = respondSchema.parse(await req.json().catch(() => ({})));
    const result = await respondInvitation(user.id, id, body.action);
    return ok(result);
  });
}
