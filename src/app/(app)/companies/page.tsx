import { CompaniesView } from "@/components/companies/CompaniesView";

export default function CompaniesPage() {
  return (
    <main className="mx-auto max-w-[1128px] px-4 py-4">
      <h1 className="pb-3 text-xl font-bold text-text-primary">Companies</h1>
      <CompaniesView />
    </main>
  );
}
