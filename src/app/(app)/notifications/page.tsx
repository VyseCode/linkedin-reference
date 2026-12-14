import { NotificationsView } from "@/components/notifications/NotificationsView";

export default function NotificationsPage() {
  return (
    <main className="mx-auto max-w-[640px] px-4 py-4">
      <h1 className="pb-3 text-xl font-bold text-text-primary">Notifications</h1>
      <NotificationsView />
    </main>
  );
}
