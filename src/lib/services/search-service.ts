import { Types } from "mongoose";
import { User } from "@/models/User";
import { Company } from "@/models/Company";
import { Job } from "@/models/Job";
import { Post } from "@/models/Post";
import { Connection } from "@/models/Connection";
import { hydrateCompanies } from "./hydration";
import { searchRegex } from "@/lib/search";
import { isoDate, toId } from "@/lib/serialize";
import type { CompanyDTO, JobDTO, PostDTO, PublicUser } from "@/lib/domain/types";
import { computeJobMatch } from "@/lib/domain/job-match";

export interface SearchResults {
  people: PublicUser[];
  companies: CompanyDTO[];
  jobs: JobDTO[];
  posts: PostDTO[];
}

export async function searchAll(
  viewerId: string | null,
  q: string,
  type: "all" | "people" | "companies" | "jobs" | "posts",
  limit = 10,
): Promise<SearchResults> {
  const rx = searchRegex(q);
  const results: SearchResults = { people: [], companies: [], jobs: [], posts: [] };

  if (type === "all" || type === "people") {
    const users = await User.find({
      $or: [{ name: rx }, { headline: rx }, { location: rx }],
      ...(viewerId ? { _id: { $ne: new Types.ObjectId(viewerId) } } : {}),
    })
      .select("name headline location avatarHue bannerHue openToWork createdAt")
      .limit(limit)
      .lean();
    results.people = users.map((u) => ({
      id: toId(u._id),
      name: u.name,
      email: "",
      headline: u.headline ?? "",
      location: u.location ?? "",
      avatarHue: u.avatarHue ?? 210,
      bannerHue: u.bannerHue ?? 210,
      openToWork: !!u.openToWork,
      createdAt: isoDate(u.createdAt),
    }));
  }

  if (type === "all" || type === "companies") {
    const companies = await Company.find({ $or: [{ name: rx }, { industry: rx }, { tagline: rx }] })
      .sort({ followerCount: -1 })
      .limit(limit)
      .lean();
    results.companies = companies.map((c) => ({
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
      following: false,
      jobCount: 0,
    }));
  }

  if (type === "all" || type === "jobs") {
    const jobs = await Job.find({ $or: [{ title: rx }, { description: rx }] })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    const companies = await hydrateCompanies(jobs.map((j) => toId(j.companyId)));
    let mySkills: string[] = [];
    if (viewerId) {
      const me = await User.findById(viewerId).select("skills").lean();
      mySkills = (me?.skills ?? []).map((s) => s.name);
    }
    results.jobs = jobs.map((j) => {
      const company = companies.get(toId(j.companyId));
      return {
        id: toId(j._id),
        title: j.title,
        companyId: toId(j.companyId),
        companyName: company?.name ?? "Unknown company",
        companyHue: company?.hue ?? 210,
        location: j.location ?? "",
        workplace: j.workplace as JobDTO["workplace"],
        type: j.type as JobDTO["type"],
        level: j.level ?? "",
        salaryMin: j.salaryMin ?? null,
        salaryMax: j.salaryMax ?? null,
        description: j.description ?? "",
        skills: j.skills ?? [],
        postedAt: isoDate(j.createdAt),
        applicants: j.applicants ?? 0,
        saved: false,
        applied: false,
        matchScore: viewerId ? computeJobMatch(mySkills, j.skills ?? []) : null,
      };
    });
  }

  if (type === "all" || type === "posts") {
    const posts = await Post.find({ content: rx, repostOf: null })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    const authorIds = posts.map((p) => toId(p.authorId));
    const authors = await User.find({ _id: { $in: authorIds } })
      .select("name headline avatarHue openToWork")
      .lean();
    const authorMap = new Map(authors.map((a) => [toId(a._id), a]));
    results.posts = posts.map((p) => {
      const author = authorMap.get(toId(p.authorId));
      return {
        id: toId(p._id),
        authorId: toId(p.authorId),
        authorName: author?.name ?? "Unknown member",
        authorHeadline: author?.headline ?? "",
        authorAvatarHue: author?.avatarHue ?? 210,
        authorOpenToWork: author?.openToWork ?? false,
        content: p.content,
        mediaKind: p.mediaKind as PostDTO["mediaKind"],
        mediaHue: p.mediaHue ?? 210,
        mediaTitle: p.mediaTitle ?? "",
        mediaSubtitle: p.mediaSubtitle ?? "",
        visibility: p.visibility as PostDTO["visibility"],
        likeCount: p.likeCount ?? 0,
        celebrateCount: p.celebrateCount ?? 0,
        supportCount: p.supportCount ?? 0,
        loveCount: p.loveCount ?? 0,
        insightfulCount: p.insightfulCount ?? 0,
        commentCount: p.commentCount ?? 0,
        repostCount: p.repostCount ?? 0,
        viewCount: p.viewCount ?? 0,
        myReaction: null,
        repostedByMe: false,
        repostOf: null,
        repostByName: null,
        createdAt: isoDate(p.createdAt),
      };
    });
  }

  void Connection;
  return results;
}
