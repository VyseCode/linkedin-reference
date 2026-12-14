import type { ProfileStrength } from "./types";

export interface StrengthInput {
  headline?: string | null;
  about?: string | null;
  location?: string | null;
  avatarHue?: number | null;
  bannerHue?: number | null;
  experienceCount: number;
  educationCount: number;
  skillsCount: number;
  hasCurrentExperience?: boolean;
}

export function computeProfileStrength(input: StrengthInput): ProfileStrength {
  const checks: { label: string; done: boolean; weight: number }[] = [
    { label: "Add a headline", done: !!input.headline?.trim(), weight: 10 },
    { label: "Write an About section", done: (input.about?.trim().length ?? 0) >= 40, weight: 15 },
    { label: "Add your location", done: !!input.location?.trim(), weight: 5 },
    { label: "Upload a profile photo", done: input.avatarHue !== null && input.avatarHue !== undefined, weight: 10 },
    { label: "Add a banner image", done: input.bannerHue !== null && input.bannerHue !== undefined, weight: 5 },
    { label: "Add work experience", done: input.experienceCount >= 1, weight: 15 },
    { label: "Add a current role", done: !!input.hasCurrentExperience, weight: 10 },
    { label: "Add education", done: input.educationCount >= 1, weight: 10 },
    { label: "Add at least 3 skills", done: input.skillsCount >= 3, weight: 10 },
    { label: "Add 5+ skills", done: input.skillsCount >= 5, weight: 10 },
  ];
  let score = 0;
  const missing: string[] = [];
  for (const c of checks) {
    if (c.done) score += c.weight;
    else missing.push(c.label);
  }
  score = Math.min(100, score);
  const level: ProfileStrength["level"] =
    score >= 90 ? "All-star" : score >= 65 ? "Advanced" : score >= 35 ? "Intermediate" : "Beginner";
  return { score, level, missing };
}
