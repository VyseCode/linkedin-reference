import { CompanyView } from "@/components/companies/CompanyView";

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CompanyView slug={slug} />;
}
