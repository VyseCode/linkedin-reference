import { Types } from "mongoose";
import { Company } from "@/models/Company";
import { CompanyFollow } from "@/models/CompanyFollow";
import { Job } from "@/models/Job";
import { User } from "@/models/User";
import { notFound } from "@/lib/errors";
import { publish } from "@/lib/events";
import { notify } from "./notifications";
import { toId } from "@/lib/serialize";
import type { CompanyDTO } from "@/lib/domain/types";

interface CompanyLean {
  _id: unknown;
  name: string;
  slug: string;
  tagline: string;
  industry: string;
  size: string;
  location: string;
  website: string;
  description: string;
  hue: number;
  followerCount: number;
}

async function toDTO(c: CompanyLean, viewerId: string | null, jobCounts: Map<string, number>): Promise<CompanyDTO> {
  let following = false;
  if (viewerId) {
    const f = await CompanyFollow.findOne({ companyId: c._id as never, userId: viewerId }).select("_id").lean();
    following = !!f;
  }
  return {
    id: toId(c._id),
    name: c.name,
    slug: c.slug,
    tagline: c.tagline ?? "",
    industry: c.industry ?? "",
    size: c.size ?? "",
    location: c.location ?? "",
    website: c.website ?? "",
    description: c.description ?? "",
    hue: c.hue ?? 210,
    followerCount: c.followerCount ?? 0,
    following,
    jobCount: jobCounts.get(toId(c._id)) ?? 0,
  };
}

export async function listCompanies(viewerId: string | null, limit = 24): Promise<CompanyDTO[]> {
  const docs = await Company.find({}).sort({ followerCount: -1 }).limit(limit).lean();
  const ids = docs.map((d) => toId(d._id));
  const [jobCountsAgg, myFollows] = await Promise.all([
    Job.aggregate<{ _id: string; count: number }>([
      { $match: { companyId: { $in: ids.map((id) => new Types.ObjectId(id)) } } },
      { $group: { _id: "$companyId", count: { $sum: 1 } } },
    ]),
    viewerId
      ? CompanyFollow.find({ userId: viewerId, companyId: { $in: ids } }).select("companyId").lean()
      : Promise.resolve([]),
  ]);
  const jobCounts = new Map(jobCountsAgg.map((j) => [toId(j._id), j.count]));
  const followSet = new Set(myFollows.map((f) => toId(f.companyId)));
  return docs.map((d) => {
    const c = d as unknown as CompanyLean;
    return {
      id: toId(c._id),
      name: c.name,
      slug: c.slug,
      tagline: c.tagline ?? "",
      industry: c.industry ?? "",
      size: c.size ?? "",
      location: c.location ?? "",
      website: c.website ?? "",
      description: c.description ?? "",
      hue: c.hue ?? 210,
      followerCount: c.followerCount ?? 0,
      following: followSet.has(toId(c._id)),
      jobCount: jobCounts.get(toId(c._id)) ?? 0,
    };
  });
}

export async function getCompany(viewerId: string | null, slugOrId: string): Promise<CompanyDTO> {
  const isId = Types.ObjectId.isValid(slugOrId);
  const doc = isId
    ? await Company.findById(slugOrId).lean()
    : await Company.findOne({ slug: slugOrId }).lean();
  if (!doc) throw notFound("Company not found");
  const jobCount = await Job.countDocuments({ companyId: doc._id });
  return toDTO(doc as unknown as CompanyLean, viewerId, new Map([[toId(doc._id), jobCount]]));
}

export async function toggleCompanyFollow(
  userId: string,
  companyId: string,
): Promise<{ following: boolean; followerCount: number }> {
  if (!Types.ObjectId.isValid(companyId)) throw notFound("Company not found");
  const company = await Company.findById(companyId).select("name followerCount").lean();
  if (!company) throw notFound("Company not found");
  const existing = await CompanyFollow.findOne({ companyId, userId }).lean();
  if (existing) {
    await CompanyFollow.deleteOne({ _id: existing._id });
    await Company.updateOne({ _id: companyId }, { $inc: { followerCount: -1 } });
    publish({ type: "company.unfollowed", entity: "company", entityId: companyId, actorId: userId });
    return { following: false, followerCount: Math.max(0, (company.followerCount ?? 0) - 1) };
  }
  await CompanyFollow.create({ companyId: new Types.ObjectId(companyId), userId: new Types.ObjectId(userId) });
  await Company.updateOne({ _id: companyId }, { $inc: { followerCount: 1 } });
  const me = await User.findById(userId).select("name").lean();
  void me;
  publish({ type: "company.followed", entity: "company", entityId: companyId, actorId: userId });
  return { following: true, followerCount: (company.followerCount ?? 0) + 1 };
}

export { notify };
