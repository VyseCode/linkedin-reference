import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { jobAlerts } from "@/lib/services/job-service";

export async function GET() {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const jobs = await jobAlerts(user.id);
    return ok({ jobs });
  });
}
