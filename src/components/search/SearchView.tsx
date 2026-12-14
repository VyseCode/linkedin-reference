"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/States";
import { api, qs } from "@/lib/api-client";
import { useToast } from "@/components/ui/Toast";
import type { SearchResults } from "@/lib/services/search-service";

type Tab = "all" | "people" | "companies" | "jobs" | "posts";

export function SearchView({ query }: { query: string }) {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("all");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [input, setInput] = useState(query);
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    if (query.trim().length < 2) {
      setResults({ people: [], companies: [], jobs: [], posts: [] });
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.get<{ results: SearchResults }>(`/api/search${qs({ q: query, type: tab, limit: 20 })}`);
      setResults(data.results);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed");
    } finally {
      setLoading(false);
    }
  }, [query, tab]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const connect = async (personId: string, name: string) => {
    setBusyId(personId);
    try {
      await api.post("/api/connections", { targetUserId: personId });
      toast(`Invitation sent to ${name.split(" ")[0]}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not send invitation", "error");
    } finally {
      setBusyId("");
    }
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: "all", label: "All" },
    { key: "people", label: "People" },
    { key: "companies", label: "Companies" },
    { key: "jobs", label: "Jobs" },
    { key: "posts", label: "Posts" },
  ];

  const total = results
    ? results.people.length + results.companies.length + results.jobs.length + results.posts.length
    : 0;

  return (
    <div className="space-y-2">
      <form
        className="flex gap-2 rounded-lg border border-border-subtle bg-bg-panel px-4 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          const q = input.trim();
          if (q.length >= 2) router.push(`/search?q=${encodeURIComponent(q)}`);
        }}
        role="search"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search people, companies, jobs, posts"
          aria-label="Search ProfBridge"
          className="h-9 flex-1 rounded-md bg-bg-input px-3 text-sm focus:outline-2 focus:outline-accent/40"
        />
        <Button type="submit" size="sm">
          Search
        </Button>
      </form>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Search filters">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              tab === t.key ? "bg-success text-white" : "border border-text-secondary/50 text-text-secondary hover:bg-bg-hover"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {query.trim().length < 2 ? (
        <EmptyState title="Type at least 2 characters" body="Search for people, companies, jobs or posts across ProfBridge." />
      ) : loading ? (
        <>
          <CardSkeleton />
          <CardSkeleton />
        </>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : total === 0 ? (
        <EmptyState
          title={`No results for "${query}"`}
          body="Check your spelling or try a broader term — for example a skill, city or company industry."
        />
      ) : (
        <div className="space-y-2">
          {results && (tab === "all" || tab === "people") && results.people.length > 0 ? (
            <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="People">
              <h2 className="text-base font-semibold text-text-primary">People</h2>
              <ul className="mt-3 divide-y divide-border-subtle">
                {results.people.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <Link href={`/profile/${p.id}`}>
                      <Avatar name={p.name} hue={p.avatarHue} size={56} openToWork={p.openToWork} />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/profile/${p.id}`} className="text-sm font-semibold text-text-primary hover:text-accent hover:underline">
                        {p.name}
                      </Link>
                      <p className="truncate text-xs text-text-secondary">{p.headline}</p>
                      <p className="text-xs text-text-muted">{p.location}</p>
                    </div>
                    <Button variant="secondary" size="sm" loading={busyId === p.id} onClick={() => void connect(p.id, p.name)}>
                      Connect
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {results && (tab === "all" || tab === "companies") && results.companies.length > 0 ? (
            <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="Companies">
              <h2 className="text-base font-semibold text-text-primary">Companies</h2>
              <ul className="mt-3 divide-y divide-border-subtle">
                {results.companies.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 py-3">
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md text-base font-bold text-white"
                      style={{ background: `linear-gradient(135deg, hsl(${c.hue} 55% 45%), hsl(${(c.hue + 40) % 360} 60% 32%))` }}
                      aria-hidden="true"
                    >
                      {c.name.slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/companies/${c.slug}`} className="text-sm font-semibold text-text-primary hover:text-accent hover:underline">
                        {c.name}
                      </Link>
                      <p className="truncate text-xs text-text-secondary">{c.tagline}</p>
                      <p className="text-xs text-text-muted">
                        {c.industry} · {c.followerCount.toLocaleString()} followers
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {results && (tab === "all" || tab === "jobs") && results.jobs.length > 0 ? (
            <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="Jobs">
              <h2 className="text-base font-semibold text-text-primary">Jobs</h2>
              <ul className="mt-3 divide-y divide-border-subtle">
                {results.jobs.map((j) => (
                  <li key={j.id} className="py-3">
                    <Link href="/jobs" className="text-sm font-semibold text-accent hover:underline">
                      {j.title}
                    </Link>
                    <p className="text-xs text-text-secondary">
                      {j.companyName} · {j.location} · {j.workplace}
                    </p>
                    {j.matchScore !== null ? (
                      <span className="mt-1 inline-block">
                        <Badge tone="success">{j.matchScore}% match</Badge>
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {results && (tab === "all" || tab === "posts") && results.posts.length > 0 ? (
            <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="Posts">
              <h2 className="text-base font-semibold text-text-primary">Posts</h2>
              <ul className="mt-3 divide-y divide-border-subtle">
                {results.posts.map((p) => (
                  <li key={p.id} className="flex items-start gap-3 py-3">
                    <Link href={`/profile/${p.authorId}`}>
                      <Avatar name={p.authorName} hue={p.authorAvatarHue} size={48} openToWork={p.authorOpenToWork} />
                    </Link>
                    <div className="min-w-0">
                      <Link href={`/post/${p.id}`} className="text-sm font-semibold text-text-primary hover:text-accent hover:underline">
                        {p.authorName}
                      </Link>
                      <p className="line-clamp-2 text-sm text-text-secondary">{p.content}</p>
                      <p className="mt-0.5 text-xs text-text-muted">
                        {p.likeCount + p.celebrateCount + p.supportCount} reactions · {p.commentCount} comments
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
