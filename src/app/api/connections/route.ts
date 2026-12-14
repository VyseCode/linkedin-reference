import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { getNetwork, sendInvitation } from "@/lib/services/connection-service";
import { connectionCreateSchema } from "@/lib/domain/validation";

export async function GET() {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const network = await getNetwork(user.id);
    return ok(network);
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const body = connectionCreateSchema.parse(await req.json().catch(() => ({})));
    const result = await sendInvitation(user.id, body.targetUserId, body.message);
    return ok(result, 201);
  });
}
