"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/States";
import { api } from "@/lib/api-client";
import { useToast } from "@/components/ui/Toast";
import type { NotificationDTO } from "@/lib/domain/types";

function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function NotificationsView() {
  const router = useRouter();
  const toast = useToast();
  const [items, setItems] = useState<NotificationDTO[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await api.get<{ notifications: NotificationDTO[]; unreadCount: number }>("/api/notifications?limit=50");
      setItems(data.notifications);
      setUnread(data.unreadCount);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load notifications");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const open = async (n: NotificationDTO) => {
    if (!n.read) {
      try {
        await api.post(`/api/notifications/${n.id}/read`);
        setItems((xs) => xs.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
        setUnread((u) => Math.max(0, u - 1));
      } catch {
        // ignore
      }
    }
    router.push(n.link || "/");
  };

  const markAll = async () => {
    try {
      await api.post("/api/notifications/read-all");
      setItems((xs) => xs.map((x) => ({ ...x, read: true })));
      setUnread(0);
      toast("All notifications marked as read");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not mark all read", "error");
    }
  };

  if (loading) {
    return (
      <div className="space-y-2">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <section className="overflow-hidden rounded-lg border border-border-subtle bg-bg-panel" aria-label="Notifications">
      <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3">
        <h2 className="text-base font-semibold text-text-primary">
          Notifications {unread > 0 ? <span className="text-accent">({unread} new)</span> : null}
        </h2>
        {unread > 0 ? (
          <Button variant="ghost" size="sm" onClick={() => void markAll()}>
            Mark all as read
          </Button>
        ) : null}
      </div>
      {items.length === 0 ? (
        <div className="p-6">
          <EmptyState
            icon={<BellIcon size={40} />}
            title="No notifications yet"
            body="Reactions, comments, invitations and job matches will show up here."
          />
        </div>
      ) : (
        <ul className="divide-y divide-border-subtle">
          {items.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => void open(n)}
                className={`flex w-full items-start gap-3 px-5 py-3 text-left transition-colors hover:bg-bg-hover ${
                  n.read ? "" : "bg-accent-soft/60"
                }`}
              >
                <Avatar name={n.actorName} hue={n.actorAvatarHue} size={48} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-text-primary">{n.title}</span>
                  {n.body ? <span className="mt-0.5 block truncate text-sm text-text-secondary">{n.body}</span> : null}
                  <span className="mt-0.5 block text-xs text-text-muted">{timeAgo(n.createdAt)}</span>
                </span>
                {!n.read ? <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-accent" aria-label="Unread" /> : null}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="border-t border-border-subtle px-5 py-3 text-center">
        <Link href="/" className="text-sm font-medium text-text-secondary hover:text-accent">
          Back to feed
        </Link>
      </div>
    </section>
  );
}
