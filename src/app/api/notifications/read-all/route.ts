import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { markAllRead } from "@/lib/services/notification-service";

export async function POST() {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    await markAllRead(user.id);
    return ok({ readAll: true });
  });
}
