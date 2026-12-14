import { JobsView } from "@/components/jobs/JobsView";

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  return (
    <main className="mx-auto max-w-[1128px] px-4 py-4">
      <h1 className="pb-3 text-xl font-bold text-text-primary">Jobs</h1>
      <JobsView initialView={view} />
    </main>
  );
}
