"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BuildingIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/States";
import { api } from "@/lib/api-client";
import { useToast } from "@/components/ui/Toast";
import type { CompanyDTO } from "@/lib/domain/types";

export function CompaniesView() {
  const toast = useToast();
  const [companies, setCompanies] = useState<CompanyDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = async () => {
    try {
      const data = await api.get<{ companies: CompanyDTO[] }>("/api/companies?limit=50");
      setCompanies(data.companies);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load companies");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const toggleFollow = async (company: CompanyDTO) => {
    setBusyId(company.id);
    try {
      const data = await api.post<{ following: boolean; followerCount: number }>(`/api/companies/${company.slug}/follow`);
      setCompanies((cs) =>
        cs.map((c) => (c.id === company.id ? { ...c, following: data.following, followerCount: data.followerCount } : c)),
      );
      toast(data.following ? `Following ${company.name}` : `Unfollowed ${company.name}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not update follow", "error");
    } finally {
      setBusyId("");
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
  if (companies.length === 0) {
    return <EmptyState icon={<BuildingIcon size={40} />} title="No companies yet" body="Company pages will appear here once they are created." />;
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {companies.map((c) => (
        <li key={c.id} className="rounded-lg border border-border-subtle bg-bg-panel px-4 py-4">
          <div className="flex items-start gap-3">
            <span
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md text-lg font-bold text-white"
              style={{ background: `linear-gradient(135deg, hsl(${c.hue} 55% 45%), hsl(${(c.hue + 40) % 360} 60% 32%))` }}
              aria-hidden="true"
            >
              {c.name.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <Link href={`/companies/${c.slug}`} className="text-[15px] font-semibold text-text-primary hover:text-accent hover:underline">
                {c.name}
              </Link>
              <p className="text-xs text-text-secondary">{c.industry}</p>
              <p className="text-xs text-text-muted">
                {c.followerCount.toLocaleString()} followers · {c.jobCount} open jobs
              </p>
            </div>
          </div>
          <p className="mt-2 line-clamp-2 text-sm text-text-secondary">{c.tagline}</p>
          <div className="mt-3 flex gap-2">
            <Button variant={c.following ? "secondary" : "outline"} size="sm" loading={busyId === c.id} onClick={() => void toggleFollow(c)}>
              {c.following ? "Following" : "+ Follow"}
            </Button>
            <Link href={`/companies/${c.slug}`}>
              <Button variant="ghost" size="sm">
                View page
              </Button>
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
