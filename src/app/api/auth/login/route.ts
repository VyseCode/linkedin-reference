import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { setSessionCookie } from "@/lib/auth";
import { loginUser } from "@/lib/services/auth-service";
import { loginSchema } from "@/lib/domain/validation";

export async function POST(req: Request) {
  return handle(async () => {
    await connectDB();
    const body = loginSchema.parse(await req.json().catch(() => ({})));
    const user = await loginUser(body.email, body.password);
    await setSessionCookie({ id: user.id, email: user.email });
    return ok({ user });
  });
}
