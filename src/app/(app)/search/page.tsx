import { SearchView } from "@/components/search/SearchView";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  return (
    <main className="mx-auto max-w-[800px] px-4 py-4">
      <h1 className="pb-3 text-xl font-bold text-text-primary">
        Search results{q ? <span className="font-normal text-text-secondary"> for “{q}”</span> : null}
      </h1>
      <SearchView query={q ?? ""} />
    </main>
  );
}
