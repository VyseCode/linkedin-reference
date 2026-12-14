import { AnalyticsView } from "@/components/analytics/AnalyticsView";

export default function AnalyticsPage() {
  return (
    <main className="mx-auto max-w-[800px] px-4 py-4">
      <h1 className="pb-3 text-xl font-bold text-text-primary">Analytics</h1>
      <AnalyticsView />
    </main>
  );
}
