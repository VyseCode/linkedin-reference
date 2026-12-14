import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { setSessionCookie } from "@/lib/auth";
import { registerUser } from "@/lib/services/auth-service";
import { registerSchema } from "@/lib/domain/validation";

export async function POST(req: Request) {
  return handle(async () => {
    await connectDB();
    const body = registerSchema.parse(await req.json().catch(() => ({})));
    const user = await registerUser(body);
    await setSessionCookie({ id: user.id, email: user.email });
    return ok({ user }, 201);
  });
}
