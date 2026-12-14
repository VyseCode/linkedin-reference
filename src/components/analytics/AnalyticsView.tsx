"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChartIcon, EyeIcon } from "@/components/icons";
import { CardSkeleton, ErrorState } from "@/components/ui/States";
import { api } from "@/lib/api-client";
import type { CreatorAnalyticsDTO } from "@/lib/domain/types";

export function AnalyticsView() {
  const [data, setData] = useState<CreatorAnalyticsDTO | null>(null);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const d = await api.get<{ analytics: CreatorAnalyticsDTO }>("/api/analytics/me");
      setData(d.analytics);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load analytics");
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!data) {
    return (
      <div className="space-y-2">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  const max = Math.max(1, ...data.viewsByDay.map((d) => d.views));
  const stats = [
    { label: "Post views", value: data.totalViews },
    { label: "Reactions", value: data.totalReactions },
    { label: "Comments", value: data.totalComments },
    { label: "Reposts", value: data.totalReposts },
    { label: "Followers", value: data.followers },
  ];

  return (
    <div className="space-y-2">
      <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="Creator analytics summary">
        <h2 className="flex items-center gap-2 text-base font-semibold text-text-primary">
          <ChartIcon size={20} className="text-accent" /> Creator analytics
        </h2>
        <p className="mt-1 text-xs text-text-secondary">
          Views are counted once per person per day (simulated). Your own views are excluded.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {stats.map((s) => (
            <div key={s.label} className="rounded-lg bg-bg-hover/60 px-3 py-3 text-center">
              <p className="text-xl font-bold text-text-primary">{s.value.toLocaleString()}</p>
              <p className="text-xs text-text-secondary">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="Views by day">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-text-primary">
          <EyeIcon size={16} className="text-accent" /> Views — last 14 days
        </h3>
        <div className="mt-4 flex h-36 items-end gap-1.5" role="img" aria-label={`Bar chart of post views over the last 14 days. Peak ${max} views in a day.`}>
          {data.viewsByDay.map((d) => (
            <div key={d.date} className="group flex flex-1 flex-col items-center gap-1">
              <span className="text-[10px] font-medium text-text-secondary opacity-0 transition-opacity group-hover:opacity-100">
                {d.views}
              </span>
              <div
                className="w-full rounded-t bg-accent transition-all duration-300 group-hover:bg-accent-hover"
                style={{ height: `${Math.max(3, Math.round((d.views / max) * 110))}px` }}
                title={`${d.date}: ${d.views} views`}
              />
              <span className="text-[9px] text-text-muted">
                {new Date(`${d.date}T00:00:00`).toLocaleDateString(undefined, { weekday: "narrow" })}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="Top posts">
        <h3 className="text-sm font-semibold text-text-primary">Top posts</h3>
        {data.topPosts.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">Publish a post to start seeing analytics here.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border-subtle">
            {data.topPosts.map((p) => (
              <li key={p.id} className="py-2.5">
                <Link href={`/post/${p.id}`} className="text-sm font-medium text-text-primary hover:text-accent hover:underline">
                  {p.snippet || "Untitled post"}
                </Link>
                <p className="text-xs text-text-muted">
                  {p.views} views · {p.reactions} reactions
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
