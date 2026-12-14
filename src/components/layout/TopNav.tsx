"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BellIcon,
  BriefcaseIcon,
  ChatIcon,
  ChevronDownIcon,
  GridIcon,
  HomeIcon,
  LogoMark,
  LogoutIcon,
  PeopleIcon,
  SearchIcon,
} from "@/components/icons";
import { Avatar } from "@/components/ui/Avatar";
import { CountBadge } from "@/components/ui/Badge";
import { useSession } from "@/lib/session";
import { api } from "@/lib/api-client";

interface NavItem {
  href: string;
  label: string;
  icon: (active: boolean) => React.ReactNode;
  badge?: number;
}

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useSession();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const load = async () => {
      try {
        const data = await api.get<{ unreadCount: number }>("/api/notifications?limit=1");
        if (!cancelled) setUnread(data.unreadCount);
      } catch {
        // ignore
      }
    };
    void load();
    const t = setInterval(load, 30000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [user, pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q.length >= 2) router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const items: NavItem[] = [
    { href: "/", label: "Home", icon: (a) => <HomeIcon size={24} className={a ? "text-text-primary" : ""} /> },
    { href: "/mynetwork", label: "My Network", icon: () => <PeopleIcon size={24} /> },
    { href: "/jobs", label: "Jobs", icon: () => <BriefcaseIcon size={24} /> },
    { href: "/messaging", label: "Messaging", icon: () => <ChatIcon size={24} /> },
    { href: "/notifications", label: "Notifications", icon: () => <BellIcon size={24} />, badge: unread },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-border-subtle bg-bg-panel">
      <div className="mx-auto flex h-[52px] max-w-[1128px] items-center gap-2 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="ProfBridge home">
          <LogoMark size={34} />
        </Link>

        <form onSubmit={submitSearch} className="relative hidden w-64 shrink-0 sm:block" role="search">
          <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search people, companies, jobs, posts"
            className="h-9 w-full rounded-md bg-bg-input pl-9 pr-3 text-sm text-text-primary placeholder:text-text-secondary focus:outline-2 focus:outline-accent/40"
          />
        </form>

        <nav className="ml-auto flex items-center" aria-label="Primary">
          {items.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex w-[68px] flex-col items-center justify-center gap-0.5 py-1 text-[11px] leading-tight transition-colors ${
                  active ? "text-text-primary" : "text-text-secondary hover:text-text-primary"
                }`}
              >
                <span className="relative">
                  {item.icon(active)}
                  {item.badge ? <CountBadge count={item.badge} /> : null}
                </span>
                <span className="hidden md:block">{item.label}</span>
                {active ? <span className="absolute inset-x-2 bottom-0 h-0.5 bg-text-primary" aria-hidden="true" /> : null}
              </Link>
            );
          })}

          <span className="mx-1 hidden h-9 w-px bg-border-subtle sm:block" aria-hidden="true" />

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Open profile menu"
              className="flex w-[68px] flex-col items-center justify-center gap-0.5 py-1 text-[11px] leading-tight text-text-secondary transition-colors hover:text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
            >
              {user ? (
                <Avatar name={user.name} hue={user.avatarHue} size={24} />
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-bg-hover text-xs font-bold">?</span>
              )}
              <span className="hidden items-center gap-0.5 md:flex">
                Me <ChevronDownIcon size={14} />
              </span>
            </button>
            {menuOpen ? (
              <div
                role="menu"
                className="pb-pop absolute right-0 top-[calc(100%+6px)] w-64 overflow-hidden rounded-lg border border-border-subtle bg-bg-panel shadow-xl"
              >
                {user ? (
                  <>
                    <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3">
                      <Avatar name={user.name} hue={user.avatarHue} size={48} openToWork={user.openToWork} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text-primary">{user.name}</p>
                        <p className="truncate text-xs text-text-secondary">{user.headline || "Add a headline"}</p>
                      </div>
                    </div>
                    <div className="border-b border-border-subtle px-4 py-2">
                      <Link
                        href={`/profile/${user.id}`}
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-md px-2 py-1.5 text-sm font-medium text-accent hover:bg-accent-soft"
                        role="menuitem"
                      >
                        View Profile
                      </Link>
                      <Link
                        href="/analytics"
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-md px-2 py-1.5 text-sm text-text-secondary hover:bg-bg-hover"
                        role="menuitem"
                      >
                        Creator analytics
                      </Link>
                    </div>
                    <div className="px-4 py-2">
                      <button
                        type="button"
                        role="menuitem"
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-text-secondary hover:bg-bg-hover"
                        onClick={async () => {
                          setMenuOpen(false);
                          await logout();
                          router.push("/login");
                        }}
                      >
                        <LogoutIcon size={16} /> Sign Out
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="px-4 py-3">
                    <Link href="/login" onClick={() => setMenuOpen(false)} className="block rounded-md px-2 py-1.5 text-sm font-medium text-accent hover:bg-accent-soft" role="menuitem">
                      Sign in
                    </Link>
                    <Link href="/join" onClick={() => setMenuOpen(false)} className="block rounded-md px-2 py-1.5 text-sm text-text-secondary hover:bg-bg-hover" role="menuitem">
                      Join ProfBridge
                    </Link>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          <span className="mx-1 hidden h-9 w-px bg-border-subtle lg:block" aria-hidden="true" />
          <button
            type="button"
            aria-label="For Business menu"
            className="hidden w-[68px] flex-col items-center justify-center gap-0.5 py-1 text-[11px] leading-tight text-text-secondary transition-colors hover:text-text-primary lg:flex"
            onClick={() => router.push("/companies")}
          >
            <GridIcon size={24} />
            <span className="flex items-center gap-0.5">
              For Business <ChevronDownIcon size={14} />
            </span>
          </button>
          <Link
            href="/premium"
            className="hidden w-[84px] flex-col items-center justify-center gap-0.5 py-1 text-center text-[11px] leading-tight text-gold hover:underline lg:flex"
          >
            Try Premium for $0
          </Link>
        </nav>
      </div>
    </header>
  );
}
