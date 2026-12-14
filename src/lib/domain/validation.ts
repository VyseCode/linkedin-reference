import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(254)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email address");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password is too long")
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/\d/, "Password must contain a number");

export const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: emailSchema,
    password: passwordSchema,
    headline: z.string().trim().max(220).optional(),
    location: z.string().trim().max(120).optional(),
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1).max(128),
  })
  .strict();

const experienceInput = z
  .object({
    title: z.string().trim().min(1).max(120),
    company: z.string().trim().min(1).max(120),
    location: z.string().trim().max(120).optional().default(""),
    startDate: z.string().datetime().nullable().optional(),
    endDate: z.string().datetime().nullable().optional(),
    current: z.boolean().optional().default(false),
    description: z.string().trim().max(2000).optional().default(""),
  })
  .strict();

const educationInput = z
  .object({
    school: z.string().trim().min(1).max(160),
    degree: z.string().trim().max(120).optional().default(""),
    field: z.string().trim().max(120).optional().default(""),
    startDate: z.string().datetime().nullable().optional(),
    endDate: z.string().datetime().nullable().optional(),
    description: z.string().trim().max(2000).optional().default(""),
  })
  .strict();

export const profilePatchSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    headline: z.string().trim().max(220).optional(),
    about: z.string().trim().max(2600).optional(),
    location: z.string().trim().max(120).optional(),
    avatarHue: z.number().int().min(0).max(360).optional(),
    bannerHue: z.number().int().min(0).max(360).optional(),
    openToWork: z.boolean().optional(),
    experience: z.array(experienceInput).max(30).optional(),
    education: z.array(educationInput).max(20).optional(),
    skills: z
      .array(z.string().trim().min(1).max(80))
      .max(50)
      .optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "No fields to update" });

export const createPostSchema = z
  .object({
    content: z.string().trim().min(1).max(3000),
    mediaKind: z.enum(["none", "gradient", "poll", "article"]).optional().default("none"),
    mediaHue: z.number().int().min(0).max(360).optional(),
    mediaTitle: z.string().trim().max(200).optional().default(""),
    mediaSubtitle: z.string().trim().max(300).optional().default(""),
    visibility: z.enum(["public", "connections"]).optional().default("public"),
    clientMutationId: z.string().max(100).optional(),
  })
  .strict();

export const reactionSchema = z
  .object({
    type: z.enum(["like", "celebrate", "support", "love", "insightful"]),
  })
  .strict();

export const createCommentSchema = z
  .object({
    content: z.string().trim().min(1).max(1000),
    parentId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional(),
  })
  .strict();

export const connectionCreateSchema = z
  .object({
    targetUserId: z.string().regex(/^[a-f\d]{24}$/i),
    message: z.string().trim().max(500).optional(),
  })
  .strict();

export const jobApplySchema = z
  .object({
    coverNote: z.string().trim().max(2000).optional().default(""),
  })
  .strict();

export const createMessageSchema = z
  .object({
    content: z.string().trim().min(1).max(2000),
    clientMutationId: z.string().max(100).optional(),
  })
  .strict();

export const endorseSchema = z
  .object({
    skillName: z.string().trim().min(1).max(80),
  })
  .strict();

export const jobListQuerySchema = z.object({
  q: z.string().max(100).optional(),
  workplace: z.enum(["Remote", "Hybrid", "On-site"]).optional(),
  type: z.enum(["Full-time", "Part-time", "Contract", "Internship"]).optional(),
  companyId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  cursor: z.string().max(500).optional(),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2).max(100),
  type: z.enum(["all", "people", "companies", "jobs", "posts"]).default("all"),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});
