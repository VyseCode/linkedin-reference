import { z } from "zod";

export const clampLimit = (raw: unknown, def = 20, max = 100): number => {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n) || n <= 0) return def;
  return Math.min(Math.max(Math.floor(n), 1), max);
};

export const clampPage = (raw: unknown): number => {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.min(Math.floor(n), 10000);
};

export interface CursorPayload {
  createdAt: string;
  id: string;
}

export function encodeCursor(createdAt: Date | string, id: string): string {
  const payload: CursorPayload = {
    createdAt: createdAt instanceof Date ? createdAt.toISOString() : createdAt,
    id,
  };
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeCursor(raw: string | null | undefined): CursorPayload | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as CursorPayload;
    if (typeof parsed.createdAt !== "string" || typeof parsed.id !== "string") return null;
    if (!/^[a-f\d]{24}$/i.test(parsed.id)) return null;
    const d = new Date(parsed.createdAt);
    if (Number.isNaN(d.getTime())) return null;
    return { createdAt: d.toISOString(), id: parsed.id };
  } catch {
    return null;
  }
}

export function cursorFilter(cursor: CursorPayload | null) {
  if (!cursor) return {};
  const createdAt = new Date(cursor.createdAt);
  return {
    $or: [
      { createdAt: { $lt: createdAt } },
      { createdAt, _id: { $lt: cursor.id } },
    ],
  };
}

export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
  cursor: z.string().max(500).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional(),
});

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
