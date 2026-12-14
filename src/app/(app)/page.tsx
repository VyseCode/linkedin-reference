import { FeedView } from "@/components/feed/FeedView";
import { AddToFeedPanel, FooterLinks, LeftProfileCard, NewsPanel, PremiumPanel } from "@/components/layout/SidePanels";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-[1128px] px-4 py-4">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[225px_minmax(0,1fr)_300px]">
        <aside className="hidden space-y-2 lg:block" aria-label="Your profile summary">
          <LeftProfileCard />
          <NewsPanel />
        </aside>
        <section aria-label="Feed">
          <FeedView />
        </section>
        <aside className="hidden space-y-2 lg:block" aria-label="Suggestions and news">
          <PremiumPanel />
          <AddToFeedPanel />
          <FooterLinks />
        </aside>
      </div>
    </main>
  );
}
