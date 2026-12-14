import { Types } from "mongoose";
import { Job } from "@/models/Job";
import { JobApplication } from "@/models/JobApplication";
import { SavedJob } from "@/models/SavedJob";
import { User } from "@/models/User";
import { conflict, notFound } from "@/lib/errors";
import { publish } from "@/lib/events";
import { notify } from "./notifications";
import { hydrateCompanies } from "./hydration";
import { computeJobMatch } from "@/lib/domain/job-match";
import { cursorFilter, decodeCursor, encodeCursor } from "@/lib/pagination";
import { searchRegex } from "@/lib/search";
import { isoDate, toId } from "@/lib/serialize";
import type { JobDTO } from "@/lib/domain/types";

interface JobLean {
  _id: unknown;
  title: string;
  companyId: unknown;
  location: string;
  workplace: string;
  type: string;
  level: string;
  salaryMin: number | null;
  salaryMax: number | null;
  description: string;
  skills: string[];
  applicants: number;
  createdAt: unknown;
}

async function hydrateJobs(jobs: JobLean[], viewerId: string | null): Promise<JobDTO[]> {
  if (jobs.length === 0) return [];
  const companies = await hydrateCompanies(jobs.map((j) => toId(j.companyId)));
  const ids = jobs.map((j) => toId(j._id));

  const [myApps, mySaved, me] = viewerId
    ? await Promise.all([
        JobApplication.find({ userId: viewerId, jobId: { $in: ids } }).select("jobId").lean(),
        SavedJob.find({ userId: viewerId, jobId: { $in: ids } }).select("jobId").lean(),
        User.findById(viewerId).select("skills").lean(),
      ])
    : [[], [], null];

  const appliedSet = new Set(myApps.map((a) => toId(a.jobId)));
  const savedSet = new Set(mySaved.map((s) => toId(s.jobId)));
  const mySkills = (me?.skills ?? []).map((s) => s.name);

  return jobs.map((j) => {
    const company = companies.get(toId(j.companyId));
    return {
      id: toId(j._id),
      title: j.title,
      companyId: toId(j.companyId),
      companyName: company?.name ?? "Unknown company",
      companyHue: company?.hue ?? 210,
      location: j.location ?? "",
      workplace: (j.workplace as JobDTO["workplace"]) ?? "Remote",
      type: (j.type as JobDTO["type"]) ?? "Full-time",
      level: j.level ?? "",
      salaryMin: j.salaryMin ?? null,
      salaryMax: j.salaryMax ?? null,
      description: j.description ?? "",
      skills: j.skills ?? [],
      postedAt: isoDate(j.createdAt),
      applicants: j.applicants ?? 0,
      saved: savedSet.has(toId(j._id)),
      applied: appliedSet.has(toId(j._id)),
      matchScore: viewerId ? computeJobMatch(mySkills, j.skills ?? []) : null,
    };
  });
}

export interface JobListOpts {
  q?: string;
  workplace?: string;
  type?: string;
  companyId?: string;
  limit: number;
  cursor?: string | null;
}

export async function listJobs(
  viewerId: string | null,
  opts: JobListOpts,
): Promise<{ jobs: JobDTO[]; nextCursor: string | null }> {
  const cursor = decodeCursor(opts.cursor ?? null);
  const filter: Record<string, unknown> = { ...cursorFilter(cursor) };
  if (opts.workplace) filter.workplace = opts.workplace;
  if (opts.type) filter.type = opts.type;
  if (opts.companyId && Types.ObjectId.isValid(opts.companyId)) {
    filter.companyId = new Types.ObjectId(opts.companyId);
  }
  if (opts.q && opts.q.trim().length >= 2) {
    filter.title = searchRegex(opts.q.trim());
  }
  const docs = await Job.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(opts.limit + 1)
    .lean();
  const hasMore = docs.length > opts.limit;
  const page = (hasMore ? docs.slice(0, opts.limit) : docs) as unknown as JobLean[];
  const nextCursor = hasMore && page.length > 0
    ? encodeCursor(page[page.length - 1].createdAt as string, toId(page[page.length - 1]._id))
    : null;
  return { jobs: await hydrateJobs(page, viewerId), nextCursor };
}

export async function getJob(viewerId: string | null, jobId: string): Promise<JobDTO> {
  if (!Types.ObjectId.isValid(jobId)) throw notFound("Job not found");
  const doc = await Job.findById(jobId).lean();
  if (!doc) throw notFound("Job not found");
  const [dto] = await hydrateJobs([doc as unknown as JobLean], viewerId);
  return dto;
}

export async function applyToJob(
  userId: string,
  jobId: string,
  coverNote: string,
): Promise<{ applicationId: string; status: string }> {
  if (!Types.ObjectId.isValid(jobId)) throw notFound("Job not found");
  const job = await Job.findById(jobId).select("title companyId").lean();
  if (!job) throw notFound("Job not found");
  const existing = await JobApplication.findOne({ jobId, userId }).lean();
  if (existing) throw conflict("You have already applied to this job");
  const app = await JobApplication.create({
    jobId: new Types.ObjectId(jobId),
    userId: new Types.ObjectId(userId),
    coverNote,
    status: "submitted",
  });
  await Job.updateOne({ _id: jobId }, { $inc: { applicants: 1 } });
  publish({ type: "job.applied", entity: "job", entityId: jobId, actorId: userId });
  return { applicationId: String(app._id), status: "submitted" };
}

export async function toggleSavedJob(userId: string, jobId: string): Promise<{ saved: boolean }> {
  if (!Types.ObjectId.isValid(jobId)) throw notFound("Job not found");
  const job = await Job.findById(jobId).select("_id").lean();
  if (!job) throw notFound("Job not found");
  const existing = await SavedJob.findOne({ jobId, userId }).lean();
  if (existing) {
    await SavedJob.deleteOne({ _id: existing._id });
    return { saved: false };
  }
  await SavedJob.create({ jobId: new Types.ObjectId(jobId), userId: new Types.ObjectId(userId) });
  publish({ type: "job.saved", entity: "job", entityId: jobId, actorId: userId });
  return { saved: true };
}

export async function listMyApplications(userId: string): Promise<JobDTO[]> {
  const apps = await JobApplication.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();
  if (apps.length === 0) return [];
  const jobs = await Job.find({ _id: { $in: apps.map((a) => a.jobId) } }).lean();
  const byId = new Map(jobs.map((j) => [toId(j._id), j as unknown as JobLean]));
  const ordered = apps.map((a) => byId.get(toId(a.jobId))).filter(Boolean) as JobLean[];
  return hydrateJobs(ordered, userId);
}

export async function listSavedJobs(userId: string): Promise<JobDTO[]> {
  const saved = await SavedJob.find({ userId }).sort({ createdAt: -1 }).limit(100).lean();
  if (saved.length === 0) return [];
  const jobs = await Job.find({ _id: { $in: saved.map((s) => s.jobId) } }).lean();
  const byId = new Map(jobs.map((j) => [toId(j._id), j as unknown as JobLean]));
  const ordered = saved.map((s) => byId.get(toId(s.jobId))).filter(Boolean) as JobLean[];
  return hydrateJobs(ordered, userId);
}

export async function jobAlerts(userId: string): Promise<JobDTO[]> {
  const me = await User.findById(userId).select("skills headline").lean();
  const mySkills = (me?.skills ?? []).map((s) => s.name.toLowerCase());
  const jobs = await Job.find({}).sort({ createdAt: -1 }).limit(60).lean();
  const hydrated = await hydrateJobs(jobs as unknown as JobLean[], userId);
  const scored = hydrated
    .map((j) => ({ job: j, score: computeJobMatch(mySkills, j.skills) }))
    .filter((x) => x.score >= 60 && !x.job.applied)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
  return scored.map((x) => ({ ...x.job, matchScore: x.score }));
}

export { notify };
