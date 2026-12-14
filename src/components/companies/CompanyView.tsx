"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BriefcaseIcon, GlobeIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/States";
import { api } from "@/lib/api-client";
import { useToast } from "@/components/ui/Toast";
import type { CompanyDTO, JobDTO } from "@/lib/domain/types";

export function CompanyView({ slug }: { slug: string }) {
  const toast = useToast();
  const [company, setCompany] = useState<CompanyDTO | null>(null);
  const [jobs, setJobs] = useState<JobDTO[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const c = await api.get<{ company: CompanyDTO }>(`/api/companies/${slug}`);
      setCompany(c.company);
      const jj = await api
        .get<{ jobs: JobDTO[] }>(`/api/jobs?companyId=${c.company.id}&limit=20`)
        .catch(() => ({ jobs: [] as JobDTO[] }));
      setJobs(jj.jobs);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load this company");
    }
  }, [slug]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const toggleFollow = async () => {
    if (!company || busy) return;
    setBusy(true);
    try {
      const data = await api.post<{ following: boolean; followerCount: number }>(`/api/companies/${company.slug}/follow`);
      setCompany({ ...company, following: data.following, followerCount: data.followerCount });
      toast(data.following ? `Following ${company.name}` : `Unfollowed ${company.name}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not update follow", "error");
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <main className="mx-auto max-w-[1128px] px-4 py-6">
        <ErrorState message={error} onRetry={() => void load()} />
      </main>
    );
  }
  if (!company) {
    return (
      <main className="mx-auto max-w-[1128px] space-y-2 px-4 py-4">
        <CardSkeleton />
        <CardSkeleton />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1128px] px-4 py-4">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-2">
          <section className="overflow-hidden rounded-lg border border-border-subtle bg-bg-panel" aria-label="Company header">
            <div
              className="h-28"
              style={{ background: `linear-gradient(120deg, hsl(${company.hue} 55% 45%), hsl(${(company.hue + 50) % 360} 60% 32%))` }}
            />
            <div className="px-5 pb-5">
              <div className="-mt-10 mb-3">
                <span
                  className="flex h-20 w-20 items-center justify-center rounded-lg border-4 border-white bg-bg-panel text-2xl font-bold text-white shadow"
                  style={{ background: `linear-gradient(135deg, hsl(${company.hue} 55% 45%), hsl(${(company.hue + 40) % 360} 32%))` }}
                  aria-hidden="true"
                >
                  {company.name.slice(0, 1)}
                </span>
              </div>
              <h1 className="text-2xl font-bold text-text-primary">{company.name}</h1>
              <p className="mt-1 text-sm text-text-secondary">{company.tagline}</p>
              <p className="mt-1 text-xs text-text-muted">
                {company.industry} · {company.size} · {company.location}
              </p>
              <p className="mt-1 text-xs text-text-secondary">{company.followerCount.toLocaleString()} followers</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant={company.following ? "secondary" : "primary"} onClick={() => void toggleFollow()} loading={busy} aria-pressed={company.following}>
                  {company.following ? "Following" : "+ Follow"}
                </Button>
                {company.website ? (
                  <a href={company.website} target="_blank" rel="noreferrer">
                    <Button variant="secondary" size="sm">
                      <GlobeIcon size={14} /> Visit website
                    </Button>
                  </a>
                ) : null}
              </div>
            </div>
          </section>

          {company.description ? (
            <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="About">
              <h2 className="text-lg font-semibold text-text-primary">About</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-text-secondary">{company.description}</p>
            </section>
          ) : null}

          <section className="rounded-lg border border-border-subtle bg-bg-panel px-5 py-4" aria-label="Open jobs">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-text-primary">
              <BriefcaseIcon size={20} /> Jobs at {company.name} ({jobs.length})
            </h2>
            {jobs.length === 0 ? (
              <p className="mt-2 text-sm text-text-secondary">No open roles right now. Follow the company to hear about new openings.</p>
            ) : (
              <ul className="mt-3 divide-y divide-border-subtle">
                {jobs.map((job) => (
                  <li key={job.id} className="py-3 first:pt-0 last:pb-0">
                    <Link href={`/jobs`} className="text-[15px] font-semibold text-accent hover:underline">
                      {job.title}
                    </Link>
                    <p className="text-xs text-text-secondary">
                      {job.location} · {job.workplace} · {job.type}
                    </p>
                    <div className="mt-1 flex gap-1.5">
                      {job.applied ? <Badge tone="success">Applied</Badge> : null}
                      {job.matchScore !== null ? <Badge tone="accent">{job.matchScore}% match</Badge> : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-2" aria-label="Company details">
          <section className="rounded-lg border border-border-subtle bg-bg-panel px-4 py-4">
            <h2 className="text-base font-semibold text-text-primary">Company details</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-text-secondary">Industry</dt>
                <dd className="text-right font-medium text-text-primary">{company.industry || "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-secondary">Company size</dt>
                <dd className="text-right font-medium text-text-primary">{company.size || "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-secondary">Headquarters</dt>
                <dd className="text-right font-medium text-text-primary">{company.location || "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-secondary">Followers</dt>
                <dd className="text-right font-medium text-text-primary">{company.followerCount.toLocaleString()}</dd>
              </div>
            </dl>
          </section>
          {jobs.length === 0 ? (
            <EmptyState title="No open roles" body="Check back soon — new roles appear here automatically." />
          ) : null}
        </aside>
      </div>
    </main>
  );
}
