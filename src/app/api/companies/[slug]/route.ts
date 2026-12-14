import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { getSessionUser } from "@/lib/auth";
import { getCompany } from "@/lib/services/company-service";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  return handle(async () => {
    await connectDB();
    const { slug } = await ctx.params;
    const session = await getSessionUser();
    const company = await getCompany(session?.id ?? null, slug);
    return ok({ company });
  });
}
