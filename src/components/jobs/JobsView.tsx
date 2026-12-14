"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BookmarkIcon, BriefcaseIcon, BuildingIcon, CheckIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Input";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/ui/States";
import { api, qs } from "@/lib/api-client";
import { useToast } from "@/components/ui/Toast";
import { matchLabel } from "@/lib/domain/job-match";
import type { JobDTO } from "@/lib/domain/types";

function salary(job: JobDTO): string {
  if (!job.salaryMin && !job.salaryMax) return "Salary not listed";
  const fmt = (n: number) => `$${Math.round(n / 1000)}k`;
  if (job.salaryMin && job.salaryMax) return `${fmt(job.salaryMin)}–${fmt(job.salaryMax)}`;
  return fmt(job.salaryMin ?? job.salaryMax ?? 0);
}

export function JobsView({ initialView }: { initialView?: string }) {
  const toast = useToast();
  const [jobs, setJobs] = useState<JobDTO[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [workplace, setWorkplace] = useState("");
  const [type, setType] = useState("");
  const [view, setView] = useState<"browse" | "saved" | "applied" | "alerts">(
    initialView === "saved" ? "saved" : "browse",
  );
  const [selected, setSelected] = useState<JobDTO | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [coverNote, setCoverNote] = useState("");
  const [busy, setBusy] = useState(false);

  const loadBrowse = useCallback(
    async (cursor?: string | null) => {
      const data = await api.get<{ jobs: JobDTO[]; nextCursor: string | null }>(
        `/api/jobs${qs({ q: q || undefined, workplace: workplace || undefined, type: type || undefined, limit: 15, cursor: cursor ?? undefined })}`,
      );
      setJobs((prev) => (cursor ? [...prev, ...data.jobs] : data.jobs));
      setNextCursor(data.nextCursor);
    },
    [q, workplace, type],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (view === "browse") await loadBrowse();
      else if (view === "saved") {
        const data = await api.get<{ jobs: JobDTO[] }>("/api/jobs/applications?kind=saved");
        setJobs(data.jobs);
        setNextCursor(null);
      } else if (view === "applied") {
        const data = await api.get<{ jobs: JobDTO[] }>("/api/jobs/applications");
        setJobs(data.jobs);
        setNextCursor(null);
      } else {
        const data = await api.get<{ jobs: JobDTO[] }>("/api/jobs/alerts");
        setJobs(data.jobs);
        setNextCursor(null);
      }
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load jobs");
    } finally {
      setLoading(false);
    }
  }, [view, loadBrowse]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const toggleSave = async (job: JobDTO) => {
    try {
      const data = await api.post<{ saved: boolean }>(`/api/jobs/${job.id}/save`);
      setJobs((js) => js.map((j) => (j.id === job.id ? { ...j, saved: data.saved } : j)));
      if (selected?.id === job.id) setSelected({ ...selected, saved: data.saved });
      toast(data.saved ? "Job saved" : "Removed from saved jobs");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save job", "error");
    }
  };

  const apply = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await api.post(`/api/jobs/${selected.id}/apply`, { coverNote: coverNote.trim() });
      toast("Application submitted");
      setApplyOpen(false);
      setCoverNote("");
      setSelected({ ...selected, applied: true });
      setJobs((js) => js.map((j) => (j.id === selected.id ? { ...j, applied: true } : j)));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not apply", "error");
    } finally {
      setBusy(false);
    }
  };

  const tabs: { key: typeof view; label: string }[] = [
    { key: "browse", label: "Recommended jobs" },
    { key: "alerts", label: "Job alerts for you" },
    { key: "saved", label: "Saved jobs" },
    { key: "applied", label: "My applications" },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Jobs views">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={view === t.key}
              onClick={() => setView(t.key)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                view === t.key ? "bg-success text-white" : "border border-text-secondary/50 text-text-secondary hover:bg-bg-hover"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {view === "browse" ? (
          <form
            className="flex flex-wrap items-center gap-2 rounded-lg border border-border-subtle bg-bg-panel px-4 py-3"
            onSubmit={(e) => {
              e.preventDefault();
              void load();
            }}
            role="search"
          >
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by title or keyword"
              aria-label="Search jobs by title"
              className="h-9 min-w-[180px] flex-1 rounded-md bg-bg-input px-3 text-sm focus:outline-2 focus:outline-accent/40"
            />
            <select
              value={workplace}
              onChange={(e) => setWorkplace(e.target.value)}
              aria-label="Filter by workplace"
              className="h-9 rounded-md border border-border-subtle bg-white px-2 text-sm"
            >
              <option value="">Any workplace</option>
              <option>Remote</option>
              <option>Hybrid</option>
              <option>On-site</option>
            </select>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              aria-label="Filter by job type"
              className="h-9 rounded-md border border-border-subtle bg-white px-2 text-sm"
            >
              <option value="">Any type</option>
              <option>Full-time</option>
              <option>Part-time</option>
              <option>Contract</option>
              <option>Internship</option>
            </select>
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>
        ) : null}

        {loading ? (
          <>
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={<BriefcaseIcon size={40} />}
            title={
              view === "saved"
                ? "No saved jobs yet"
                : view === "applied"
                  ? "No applications yet"
                  : view === "alerts"
                    ? "No new matches"
                    : "No jobs match your filters"
            }
            body={
              view === "alerts"
                ? "Add more skills to your profile and we will surface stronger matches here."
                : "Try a different keyword or clear the filters to see more roles."
            }
          />
        ) : (
          <ul className="space-y-2">
            {jobs.map((job) => (
              <li key={job.id}>
                <JobRow job={job} onSelect={() => setSelected(job)} onSave={() => void toggleSave(job)} />
              </li>
            ))}
          </ul>
        )}

        {view === "browse" && nextCursor && !loading ? (
          <div className="text-center">
            <Button
              variant="secondary"
              onClick={() => {
                setLoading(true);
                void loadBrowse(nextCursor).finally(() => setLoading(false));
              }}
            >
              Show more jobs
            </Button>
          </div>
        ) : null}
      </div>

      <aside className="hidden lg:block" aria-label="Job detail">
        {selected ? (
          <JobDetail job={selected} onSave={() => void toggleSave(selected)} onApply={() => setApplyOpen(true)} />
        ) : (
          <div className="sticky top-[68px] rounded-lg border border-border-subtle bg-bg-panel px-5 py-8 text-center">
            <BriefcaseIcon size={36} className="mx-auto text-text-muted" />
            <p className="mt-3 text-sm font-medium text-text-primary">Select a job to see details</p>
            <p className="mt-1 text-xs text-text-secondary">Match scores are computed from your profile skills.</p>
          </div>
        )}
      </aside>

      <Modal open={!!selected && applyOpen} onClose={() => setApplyOpen(false)} title={selected ? `Apply — ${selected.title}` : "Apply"}>
        {selected ? (
          <div>
            <p className="text-sm text-text-secondary">
              Applying to <span className="font-semibold text-text-primary">{selected.title}</span> at{" "}
              <span className="font-semibold text-text-primary">{selected.companyName}</span>. This is a simulated
              application — no real submission leaves ProfBridge.
            </p>
            <div className="mt-4">
              <label htmlFor="cover-note" className="mb-1 block text-sm font-semibold text-text-primary">
                Cover note (optional)
              </label>
              <Textarea
                id="cover-note"
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder="Why are you a great fit for this role?"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setApplyOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => void apply()} loading={busy}>
                Submit application
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {selected ? (
        <div className="lg:hidden">
          <Modal open={!!selected && !applyOpen} onClose={() => setSelected(null)} title={selected.title}>
            <JobDetail job={selected} onSave={() => void toggleSave(selected)} onApply={() => setApplyOpen(true)} bare />
          </Modal>
        </div>
      ) : null}
    </div>
  );
}

function JobRow({ job, onSelect, onSave }: { job: JobDTO; onSelect: () => void; onSave: () => void }) {
  return (
    <div className="rounded-lg border border-border-subtle bg-bg-panel px-4 py-3 transition-colors hover:bg-bg-hover/40">
      <div className="flex items-start gap-3">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md text-sm font-bold text-white"
          style={{ background: `linear-gradient(135deg, hsl(${job.companyHue} 55% 45%), hsl(${(job.companyHue + 40) % 360} 60% 32%))` }}
          aria-hidden="true"
        >
          {job.companyName.slice(0, 1)}
        </span>
        <div className="min-w-0 flex-1">
          <button type="button" onClick={onSelect} className="text-left text-[15px] font-semibold text-accent hover:underline">
            {job.title}
          </button>
          <p className="text-sm text-text-primary">{job.companyName}</p>
          <p className="text-xs text-text-secondary">
            {job.location} · {job.workplace} · {job.type}
          </p>
          <p className="mt-0.5 text-xs text-text-secondary">{salary(job)}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {job.matchScore !== null ? (
              <Badge tone={job.matchScore >= 65 ? "success" : "accent"}>
                {job.matchScore}% match · {matchLabel(job.matchScore)}
              </Badge>
            ) : null}
            {job.applied ? <Badge tone="success">Applied</Badge> : null}
            <span className="text-xs text-text-muted">{job.applicants} applicants</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onSave}
          aria-pressed={job.saved}
          aria-label={job.saved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
          className={`shrink-0 rounded-full p-1.5 transition-colors hover:bg-bg-hover ${job.saved ? "text-accent" : "text-text-secondary"}`}
        >
          <BookmarkIcon size={20} />
        </button>
      </div>
    </div>
  );
}

function JobDetail({
  job,
  onSave,
  onApply,
  bare,
}: {
  job: JobDTO;
  onSave: () => void;
  onApply: () => void;
  bare?: boolean;
}) {
  const content = (
    <>
      <div className="flex items-start gap-3">
        <span
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md text-lg font-bold text-white"
          style={{ background: `linear-gradient(135deg, hsl(${job.companyHue} 55% 45%), hsl(${(job.companyHue + 40) % 360} 60% 32%))` }}
          aria-hidden="true"
        >
          {job.companyName.slice(0, 1)}
        </span>
        <div>
          <h3 className="text-lg font-bold leading-snug text-text-primary">{job.title}</h3>
          <Link href={`/companies/${job.companyId}`} className="text-sm font-medium text-accent hover:underline">
            {job.companyName}
          </Link>
          <p className="text-xs text-text-secondary">
            {job.location} · {job.workplace} · {job.type} · {job.level}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Badge tone="neutral">{salary(job)}</Badge>
        <Badge tone="neutral">{job.applicants} applicants</Badge>
        {job.matchScore !== null ? <Badge tone="success">{job.matchScore}% match</Badge> : null}
      </div>

      <div className="mt-4 flex gap-2">
        {job.applied ? (
          <Button disabled>
            <CheckIcon size={16} /> Application submitted
          </Button>
        ) : (
          <Button onClick={onApply}>Apply</Button>
        )}
        <Button variant="secondary" onClick={onSave} aria-pressed={job.saved}>
          <BookmarkIcon size={16} /> {job.saved ? "Saved" : "Save"}
        </Button>
      </div>

      {job.skills.length > 0 ? (
        <div className="mt-4">
          <h4 className="text-sm font-semibold text-text-primary">Skills</h4>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {job.skills.map((s) => (
              <Badge key={s} tone="accent">
                {s}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-4">
        <h4 className="text-sm font-semibold text-text-primary">About the job</h4>
        <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-text-secondary">{job.description}</p>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-text-muted">
        <BuildingIcon size={14} /> Posted {job.postedAt ? new Date(job.postedAt).toLocaleDateString() : "recently"} · Simulated listing
      </p>
    </>
  );

  if (bare) return <div>{content}</div>;
  return (
    <div className="sticky top-[68px] rounded-lg border border-border-subtle bg-bg-panel px-5 py-4">{content}</div>
  );
}

export { Avatar };
