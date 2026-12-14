import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { listMyApplications, listSavedJobs } from "@/lib/services/job-service";

export async function GET(req: Request) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const url = new URL(req.url);
    const kind = url.searchParams.get("kind");
    if (kind === "saved") {
      const jobs = await listSavedJobs(user.id);
      return ok({ jobs });
    }
    const jobs = await listMyApplications(user.id);
    return ok({ jobs });
  });
}
