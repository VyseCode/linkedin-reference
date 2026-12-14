import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { getCreatorAnalytics } from "@/lib/services/analytics-service";

export async function GET() {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const analytics = await getCreatorAnalytics(user.id);
    return ok({ analytics });
  });
}
