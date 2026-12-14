import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { removeConnection } from "@/lib/services/connection-service";

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const { id } = await ctx.params;
    await removeConnection(user.id, id);
    return ok({ removed: true });
  });
}
