import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { getProfile, updateProfile } from "@/lib/services/profile-service";
import { profilePatchSchema } from "@/lib/domain/validation";

export async function GET() {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const profile = await getProfile(user.id, user.id);
    return ok({ profile });
  });
}

export async function PATCH(req: Request) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const body = profilePatchSchema.parse(await req.json().catch(() => ({})));
    const profile = await updateProfile(user.id, body);
    return ok({ profile });
  });
}
