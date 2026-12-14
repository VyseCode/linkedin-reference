import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { getSessionUser } from "@/lib/auth";
import { listCompanies } from "@/lib/services/company-service";
import { clampLimit } from "@/lib/pagination";

export async function GET(req: Request) {
  return handle(async () => {
    await connectDB();
    const session = await getSessionUser();
    const url = new URL(req.url);
    const limit = clampLimit(url.searchParams.get("limit"), 24, 100);
    const companies = await listCompanies(session?.id ?? null, limit);
    return ok({ companies });
  });
}
