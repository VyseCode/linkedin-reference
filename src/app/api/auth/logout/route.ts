import { handle, ok } from "@/lib/errors";
import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  return handle(async () => {
    await clearSessionCookie();
    return ok({ loggedOut: true });
  });
}
