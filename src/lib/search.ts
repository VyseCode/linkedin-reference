export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function sanitizeQuery(raw: string | null | undefined, maxLen = 100): string {
  if (!raw) return "";
  return raw.trim().slice(0, maxLen);
}

export function searchRegex(q: string): RegExp {
  return new RegExp(escapeRegex(q), "i");
}
