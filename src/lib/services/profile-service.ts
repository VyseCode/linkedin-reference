import { Types } from "mongoose";
import { User } from "@/models/User";
import { Connection } from "@/models/Connection";
import { Endorsement } from "@/models/Endorsement";
import { notFound, badRequest } from "@/lib/errors";
import { publish } from "@/lib/events";
import { notify } from "./notifications";
import { computeProfileStrength } from "@/lib/domain/profile-strength";
import { isoDate, toId } from "@/lib/serialize";
import type { ProfileDTO, PublicUser } from "@/lib/domain/types";

type ExperienceInput = {
  title: string;
  company: string;
  location?: string;
  startDate?: string | null;
  endDate?: string | null;
  current?: boolean;
  description?: string;
};

type EducationInput = {
  school: string;
  degree?: string;
  field?: string;
  startDate?: string | null;
  endDate?: string | null;
  description?: string;
};

export interface ProfilePatch {
  name?: string;
  headline?: string;
  about?: string;
  location?: string;
  avatarHue?: number;
  bannerHue?: number;
  openToWork?: boolean;
  experience?: ExperienceInput[];
  education?: EducationInput[];
  skills?: string[];
}

function toDate(v?: string | null): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function getProfile(viewerId: string | null, targetId: string): Promise<ProfileDTO> {
  if (!Types.ObjectId.isValid(targetId)) throw notFound("Profile not found");
  const user = await User.findById(targetId).lean();
  if (!user) throw notFound("Profile not found");

  const [connCount, followerCount, endorsements, myEndorsements, connection] = await Promise.all([
    Connection.countDocuments({
      status: "accepted",
      $or: [{ requesterId: targetId }, { addresseeId: targetId }],
    }),
    Connection.countDocuments({ addresseeId: targetId, status: "accepted" }),
    Endorsement.find({ targetUserId: targetId }).select("endorserId skillName").lean(),
    viewerId
      ? Endorsement.find({ targetUserId: targetId, endorserId: viewerId }).select("skillName").lean()
      : Promise.resolve([]),
    viewerId && viewerId !== targetId
      ? Connection.findOne({
          $or: [
            { requesterId: viewerId, addresseeId: targetId },
            { requesterId: targetId, addresseeId: viewerId },
          ],
        })
          .select("requesterId status")
          .lean()
      : Promise.resolve(null),
  ]);

  const endorsementCounts = new Map<string, number>();
  for (const e of endorsements) {
    endorsementCounts.set(e.skillName, (endorsementCounts.get(e.skillName) ?? 0) + 1);
  }

  const skills = (user.skills ?? []).map((s) => ({
    name: s.name,
    endorsements: endorsementCounts.get(s.name) ?? s.endorsements ?? 0,
  }));

  let connectionStatus: ProfileDTO["connectionStatus"] = "none";
  if (!viewerId) connectionStatus = "none";
  else if (viewerId === targetId) connectionStatus = "self";
  else if (connection) {
    if (connection.status === "accepted") connectionStatus = "connected";
    else if (toId(connection.requesterId) === viewerId) connectionStatus = "pending_outgoing";
    else connectionStatus = "pending_incoming";
  }

  const strength = computeProfileStrength({
    headline: user.headline,
    about: user.about,
    location: user.location,
    avatarHue: user.avatarHue,
    bannerHue: user.bannerHue,
    experienceCount: user.experience?.length ?? 0,
    educationCount: user.education?.length ?? 0,
    skillsCount: skills.length,
    hasCurrentExperience: (user.experience ?? []).some((e) => e.current),
  });

  return {
    id: toId(user._id),
    name: user.name,
    email: viewerId === targetId ? user.email : "",
    headline: user.headline ?? "",
    about: user.about ?? "",
    location: user.location ?? "",
    avatarHue: user.avatarHue ?? 210,
    bannerHue: user.bannerHue ?? 210,
    openToWork: !!user.openToWork,
    experience: (user.experience ?? []).map((e) => ({
      id: toId(e._id),
      title: e.title,
      company: e.company,
      location: e.location ?? "",
      startDate: isoDate(e.startDate),
      endDate: isoDate(e.endDate),
      current: !!e.current,
      description: e.description ?? "",
    })),
    education: (user.education ?? []).map((e) => ({
      id: toId(e._id),
      school: e.school,
      degree: e.degree ?? "",
      field: e.field ?? "",
      startDate: isoDate(e.startDate),
      endDate: isoDate(e.endDate),
      description: e.description ?? "",
    })),
    skills,
    connectionCount: connCount,
    followerCount,
    profileStrength: strength,
    isSelf: viewerId === targetId,
    connectionStatus,
    endorsedByMe: myEndorsements.map((e) => e.skillName),
    createdAt: isoDate(user.createdAt),
  };
}

export async function updateProfile(userId: string, patch: ProfilePatch): Promise<ProfileDTO> {
  const update: Record<string, unknown> = {};
  if (patch.name !== undefined) update.name = patch.name;
  if (patch.headline !== undefined) update.headline = patch.headline;
  if (patch.about !== undefined) update.about = patch.about;
  if (patch.location !== undefined) update.location = patch.location;
  if (patch.avatarHue !== undefined) update.avatarHue = patch.avatarHue;
  if (patch.bannerHue !== undefined) update.bannerHue = patch.bannerHue;
  if (patch.openToWork !== undefined) update.openToWork = patch.openToWork;
  if (patch.experience !== undefined) {
    update.experience = patch.experience.map((e) => ({
      title: e.title,
      company: e.company,
      location: e.location ?? "",
      startDate: toDate(e.startDate),
      endDate: e.current ? null : toDate(e.endDate),
      current: !!e.current,
      description: e.description ?? "",
    }));
  }
  if (patch.education !== undefined) {
    update.education = patch.education.map((e) => ({
      school: e.school,
      degree: e.degree ?? "",
      field: e.field ?? "",
      startDate: toDate(e.startDate),
      endDate: toDate(e.endDate),
      description: e.description ?? "",
    }));
  }
  if (patch.skills !== undefined) {
    const seen = new Set<string>();
    const skills: { name: string; endorsements: number }[] = [];
    for (const raw of patch.skills) {
      const name = raw.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      skills.push({ name, endorsements: 0 });
    }
    // Preserve existing endorsement counts where the skill already existed.
    const existing = await User.findById(userId).select("skills").lean();
    const prev = new Map((existing?.skills ?? []).map((s) => [s.name.toLowerCase(), s.endorsements ?? 0]));
    for (const s of skills) s.endorsements = prev.get(s.name.toLowerCase()) ?? 0;
    update.skills = skills;
  }
  if (Object.keys(update).length === 0) throw badRequest("No fields to update");
  const updated = await User.findByIdAndUpdate(userId, { $set: update }, { new: true }).lean();
  if (!updated) throw notFound("Profile not found");
  publish({ type: "profile.updated", entity: "user", entityId: userId });
  return getProfile(userId, userId);
}

export async function endorseSkill(
  endorserId: string,
  targetUserId: string,
  skillName: string,
): Promise<{ endorsed: boolean; count: number }> {
  if (!Types.ObjectId.isValid(targetUserId)) throw notFound("Profile not found");
  if (endorserId === targetUserId) throw badRequest("You cannot endorse your own skills");
  const target = await User.findById(targetUserId).select("name skills").lean();
  if (!target) throw notFound("Profile not found");
  const skill = (target.skills ?? []).find((s) => s.name.toLowerCase() === skillName.trim().toLowerCase());
  if (!skill) throw badRequest("Skill not found on this profile");

  const existing = await Endorsement.findOne({
    targetUserId,
    endorserId,
    skillName: skill.name,
  }).lean();

  if (existing) {
    await Endorsement.deleteOne({ _id: existing._id });
    await User.updateOne(
      { _id: targetUserId, "skills.name": skill.name },
      { $inc: { "skills.$.endorsements": -1 } },
    );
    const count = await Endorsement.countDocuments({ targetUserId, skillName: skill.name });
    return { endorsed: false, count };
  }

  await Endorsement.create({
    targetUserId: new Types.ObjectId(targetUserId),
    endorserId: new Types.ObjectId(endorserId),
    skillName: skill.name,
  });
  await User.updateOne(
    { _id: targetUserId, "skills.name": skill.name },
    { $inc: { "skills.$.endorsements": 1 } },
  );
  const endorser = await User.findById(endorserId).select("name").lean();
  await notify(targetUserId, "endorsement", {
    actorId: endorserId,
    title: `${endorser?.name ?? "Someone"} endorsed you for ${skill.name}`,
    body: `Your skill "${skill.name}" received a new endorsement.`,
    link: `/profile/${targetUserId}`,
  });
  publish({ type: "skill.endorsed", entity: "user", entityId: targetUserId });
  const count = await Endorsement.countDocuments({ targetUserId, skillName: skill.name });
  return { endorsed: true, count };
}

export function toPublic(u: PublicUser): PublicUser {
  return u;
}
