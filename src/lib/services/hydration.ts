import { Types } from "mongoose";
import { User } from "@/models/User";
import { Company } from "@/models/Company";
import { isoDate, toId } from "@/lib/serialize";
import type { PublicUser } from "@/lib/domain/types";

export interface UserLite {
  _id: unknown;
  name: string;
  headline?: string;
  location?: string;
  avatarHue?: number;
  bannerHue?: number;
  openToWork?: boolean;
  createdAt?: unknown;
}

export function toPublicUser(u: UserLite): PublicUser {
  return {
    id: toId(u._id),
    name: u.name,
    email: "",
    headline: u.headline ?? "",
    location: u.location ?? "",
    avatarHue: u.avatarHue ?? 210,
    bannerHue: u.bannerHue ?? 210,
    openToWork: !!u.openToWork,
    createdAt: isoDate(u.createdAt),
  };
}

export async function hydrateUsers(ids: string[]): Promise<Map<string, PublicUser>> {
  const unique = [...new Set(ids.filter((id) => Types.ObjectId.isValid(id)))];
  const map = new Map<string, PublicUser>();
  if (unique.length === 0) return map;
  const docs = await User.find({ _id: { $in: unique } })
    .select("name headline location avatarHue bannerHue openToWork createdAt")
    .lean();
  for (const d of docs) {
    const pub = toPublicUser(d as unknown as UserLite);
    map.set(pub.id, pub);
  }
  return map;
}

export interface CompanyLite {
  _id: unknown;
  name: string;
  slug: string;
  tagline?: string;
  industry?: string;
  size?: string;
  location?: string;
  website?: string;
  description?: string;
  hue?: number;
  followerCount?: number;
}

export async function hydrateCompanies(ids: string[]): Promise<Map<string, CompanyLite>> {
  const unique = [...new Set(ids.filter((id) => Types.ObjectId.isValid(id)))];
  const map = new Map<string, CompanyLite>();
  if (unique.length === 0) return map;
  const docs = await Company.find({ _id: { $in: unique } })
    .select("name slug tagline industry size location website description hue followerCount")
    .lean();
  for (const d of docs) {
    map.set(toId(d._id), d as unknown as CompanyLite);
  }
  return map;
}

export { initials } from "@/lib/initials";
