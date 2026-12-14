import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { listNotifications } from "@/lib/services/notification-service";
import { clampLimit } from "@/lib/pagination";

export async function GET(req: Request) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const url = new URL(req.url);
    const limit = clampLimit(url.searchParams.get("limit"), 50, 100);
    const data = await listNotifications(user.id, limit);
    return ok(data);
  });
}
