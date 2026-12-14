"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/States";
import { api } from "@/lib/api-client";
import { useSession } from "@/lib/session";
import type { PublicUser } from "@/lib/domain/types";

const NEWS_ITEMS = [
  { title: "Hiring slows as teams focus on retention", source: "ProfBridge News", time: "2h ago", readers: "18,204 readers" },
  { title: "Remote roles rebound in product and design", source: "ProfBridge News", time: "4h ago", readers: "12,930 readers" },
  { title: "AI copilots reshape everyday knowledge work", source: "ProfBridge News", time: "6h ago", readers: "31,477 readers" },
  { title: "Cities compete for next wave of tech hubs", source: "ProfBridge News", time: "9h ago", readers: "8,112 readers" },
  { title: "Creator economy crosses a new milestone", source: "ProfBridge News", time: "12h ago", readers: "6,540 readers" },
];

export function LeftProfileCard() {
  const { user } = useSession();
  const [stats, setStats] = useState<{ connections: number; followers: number } | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const t = setTimeout(() => {
      void (async () => {
        try {
          const data = await api.get<{ profile: { connectionCount: number; followerCount: number } }>(`/api/profile/${user.id}`);
          if (!cancelled) setStats({ connections: data.profile.connectionCount, followers: data.profile.followerCount });
        } catch {
          // ignore
        }
      })();
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [user]);

  if (!user) {
    return (
      <div className="overflow-hidden rounded-lg border border-border-subtle bg-bg-panel">
        <div className="h-14 bg-gradient-to-r from-accent to-accent-hover" />
        <div className="px-3 pb-4 pt-0">
          <Skeleton className="mx-auto -mt-8 h-16 w-16 rounded-full" />
          <Skeleton className="mx-auto mt-3 h-4 w-32" />
          <Skeleton className="mx-auto mt-2 h-3 w-44" />
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border-subtle bg-bg-panel">
      <Link href={`/profile/${user.id}`} className="block" aria-label={`View your profile, ${user.name}`}>
        <div
          className="h-14"
          style={{ background: `linear-gradient(120deg, hsl(${user.bannerHue} 55% 45%), hsl(${(user.bannerHue + 50) % 360} 60% 32%))` }}
        />
        <div className="px-3 pb-3">
          <div className="-mt-8 mb-2 flex justify-center">
            <Avatar name={user.name} hue={user.avatarHue} size={64} openToWork={user.openToWork} className="border-2 border-white" />
          </div>
          <p className="text-center text-base font-semibold text-text-primary hover:text-accent hover:underline">{user.name}</p>
          <p className="mt-0.5 text-center text-xs leading-snug text-text-secondary">{user.headline || "Add a headline to get discovered"}</p>
        </div>
      </Link>
      <div className="border-t border-border-subtle px-3 py-2.5 text-xs">
        <Link href="/mynetwork" className="flex items-center justify-between py-0.5 text-text-secondary hover:text-accent">
          <span>Connections</span>
          <span className="font-semibold text-accent">{stats?.connections ?? "—"}</span>
        </Link>
        <Link href={`/profile/${user.id}`} className="flex items-center justify-between py-0.5 text-text-secondary hover:text-accent">
          <span>Followers</span>
          <span className="font-semibold text-accent">{stats?.followers ?? "—"}</span>
        </Link>
      </div>
      <div className="border-t border-border-subtle px-3 py-2.5">
        <p className="text-[11px] text-text-muted">Access exclusive tools &amp; insights</p>
        <Link href="/premium" className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-text-primary hover:text-accent">
          <span className="flex h-3.5 w-3.5 items-center justify-center rounded-sm bg-gold text-[9px] font-bold text-white">P</span>
          Try Premium for $0
        </Link>
      </div>
      <div className="border-t border-border-subtle px-3 py-2.5">
        <Link href="/jobs?view=saved" className="flex items-center gap-2 text-xs font-semibold text-text-primary hover:text-accent">
          <span aria-hidden="true">🔖</span> Saved items
        </Link>
      </div>
    </div>
  );
}

export function NewsPanel() {
  return (
    <section className="rounded-lg border border-border-subtle bg-bg-panel px-3 py-3" aria-label="ProfBridge News">
      <h2 className="px-1 text-base font-semibold text-text-primary">ProfBridge News</h2>
      <ul className="mt-2 space-y-1">
        {NEWS_ITEMS.map((item) => (
          <li key={item.title}>
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              className="block rounded-md px-1 py-1.5 transition-colors hover:bg-bg-hover"
            >
              <p className="text-sm font-semibold leading-snug text-text-primary">{item.title}</p>
              <p className="mt-0.5 text-xs text-text-muted">
                {item.time} · {item.readers}
              </p>
            </a>
          </li>
        ))}
      </ul>
      <button type="button" className="mt-1 px-1 text-xs font-medium text-text-secondary hover:text-accent">
        Show more
      </button>
    </section>
  );
}

export function PremiumPanel() {
  return (
    <section className="rounded-lg border border-border-subtle bg-bg-panel px-4 py-4 text-center" aria-label="ProfBridge Premium">
      <p className="text-xs text-text-secondary">
        {`Ada, Lin and 2.4M others use ProfBridge Premium`}
      </p>
      <div className="mt-3 flex items-center justify-center gap-2">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-hover text-sm font-bold text-white">PB</span>
        <span className="flex h-12 w-12 items-center justify-center rounded-md bg-gold text-base font-bold text-white">P</span>
      </div>
      <p className="mt-3 text-sm text-text-secondary">
        See who viewed your profile in the last 365 days
      </p>
      <Link href="/premium" className="mt-3 inline-block">
        <Button variant="outline" size="sm">
          Try for free
        </Button>
      </Link>
      <p className="mt-2 text-[11px] text-text-muted">Simulated premium — no payment is collected.</p>
    </section>
  );
}

export function AddToFeedPanel() {
  const { user } = useSession();
  const [people, setPeople] = useState<PublicUser[]>([]);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const t = setTimeout(() => {
      void (async () => {
        try {
          const data = await api.get<{ suggestions: PublicUser[] }>("/api/connections");
          if (!cancelled) setPeople(data.suggestions.slice(0, 3));
        } catch {
          // ignore
        }
      })();
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [user]);

  const connect = async (person: PublicUser) => {
    setBusyIds((s) => new Set(s).add(person.id));
    try {
      await api.post("/api/connections", { targetUserId: person.id });
      setPeople((ps) => ps.filter((p) => p.id !== person.id));
    } catch {
      // ignore
    } finally {
      setBusyIds((s) => {
        const next = new Set(s);
        next.delete(person.id);
        return next;
      });
    }
  };

  if (!user || people.length === 0) return null;

  return (
    <section className="rounded-lg border border-border-subtle bg-bg-panel px-3 py-3" aria-label="Add to your feed">
      <h2 className="px-1 text-base font-semibold text-text-primary">Add to your feed</h2>
      <ul className="mt-2 space-y-3">
        {people.map((p) => (
          <li key={p.id} className="flex items-center gap-2.5 px-1">
            <Link href={`/profile/${p.id}`}>
              <Avatar name={p.name} hue={p.avatarHue} size={40} openToWork={p.openToWork} />
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/profile/${p.id}`} className="block truncate text-sm font-semibold text-text-primary hover:text-accent hover:underline">
                {p.name}
              </Link>
              <p className="truncate text-xs text-text-secondary">{p.headline}</p>
              <button
                type="button"
                onClick={() => void connect(p)}
                disabled={busyIds.has(p.id)}
                className="mt-1 inline-flex h-7 items-center rounded-full border border-text-secondary/60 px-3 text-xs font-semibold text-text-secondary transition-colors hover:border-text-primary hover:bg-bg-hover hover:text-text-primary disabled:opacity-50"
              >
                + Connect
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-2 px-1">
        <Badge tone="accent">Suggested for you</Badge>
      </div>
    </section>
  );
}

export function FooterLinks() {
  const links = ["About", "Accessibility", "Help Center", "Privacy & Terms", "Ad Choices", "Advertising", "Business Services", "Get the ProfBridge app", "More"];
  return (
    <footer className="px-2 py-4 text-center">
      <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1" aria-label="Footer">
        {links.map((l) => (
          <a key={l} href="#" onClick={(e) => e.preventDefault()} className="text-[11px] text-text-secondary hover:text-accent hover:underline">
            {l}
          </a>
        ))}
      </nav>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] font-medium text-text-secondary">
        <span className="font-bold text-accent">ProfBridge</span> Corporation © 2026
      </p>
    </footer>
  );
}
