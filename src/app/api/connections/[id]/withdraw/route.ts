import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { withdrawInvitation } from "@/lib/services/connection-service";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const { id } = await ctx.params;
    await withdrawInvitation(user.id, id);
    return ok({ withdrawn: true });
  });
}
