import { Types } from "mongoose";
import { User } from "@/models/User";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { badRequest, conflict, unauthorized } from "@/lib/errors";
import { publish } from "@/lib/events";
import { toPublicUser } from "./hydration";
import type { PublicUser } from "@/lib/domain/types";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  headline?: string;
  location?: string;
}

export async function registerUser(input: RegisterInput): Promise<PublicUser> {
  const existing = await User.findOne({ email: input.email }).select("_id").lean();
  if (existing) throw conflict("An account with this email already exists");
  const hue = Math.floor(Math.abs([...input.email].reduce((a, c) => a + c.charCodeAt(0), 0)) % 360);
  const passwordHash = await hashPassword(input.password);
  const user = await User.create({
    email: input.email,
    passwordHash,
    name: input.name,
    headline: input.headline ?? "",
    location: input.location ?? "",
    avatarHue: hue,
    bannerHue: (hue + 40) % 360,
    openToWork: false,
    experience: [],
    education: [],
    skills: [],
  });
  publish({ type: "user.registered", entity: "user", entityId: String(user._id) });
  return { ...toPublicUser(user.toObject() as never), email: input.email };
}

export async function loginUser(email: string, password: string): Promise<PublicUser> {
  const user = await User.findOne({ email }).select("+passwordHash").lean();
  if (!user) throw unauthorized("Invalid email or password");
  const okPw = await verifyPassword(password, user.passwordHash as string);
  if (!okPw) throw unauthorized("Invalid email or password");
  return { ...toPublicUser(user as never), email };
}

export async function getUserById(id: string): Promise<PublicUser | null> {
  if (!Types.ObjectId.isValid(id)) return null;
  const user = await User.findById(id)
    .select("name email headline location avatarHue bannerHue openToWork createdAt")
    .lean();
  if (!user) return null;
  return { ...toPublicUser(user as never), email: (user as { email?: string }).email ?? "" };
}

export function hueForEmail(email: string): number {
  return Math.floor(Math.abs([...email].reduce((a, c) => a + c.charCodeAt(0), 0)) % 360);
}

export { badRequest };
