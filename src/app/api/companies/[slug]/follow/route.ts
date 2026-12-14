import { connectDB } from "@/lib/db";
import { handle, ok } from "@/lib/errors";
import { requireUser } from "@/lib/auth";
import { getCompany, toggleCompanyFollow } from "@/lib/services/company-service";

export async function POST(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  return handle(async () => {
    await connectDB();
    const user = await requireUser();
    const { slug } = await ctx.params;
    const company = await getCompany(user.id, slug);
    const result = await toggleCompanyFollow(user.id, company.id);
    return ok(result);
  });
}
