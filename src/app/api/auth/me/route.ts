import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { getSessionUser } from "@/lib/auth";
import { getUserById } from "@/lib/services/auth-service";

export async function GET() {
  return handle(async () => {
    await connectDB();
    const session = await getSessionUser();
    if (!session) return ok({ user: null });
    const user = await getUserById(session.id);
    return ok({ user });
  });
}
