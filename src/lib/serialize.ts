export function serialize<T>(doc: T): Record<string, unknown> {
  if (doc && typeof doc === "object") {
    const anyDoc = doc as unknown as { toJSON?: () => Record<string, unknown> };
    if (typeof anyDoc.toJSON === "function") return anyDoc.toJSON();
    return doc as Record<string, unknown>;
  }
  return {};
}

export function toId(v: unknown): string {
  if (v && typeof v === "object" && "toString" in (v as object)) {
    return (v as { toString(): string }).toString();
  }
  return String(v ?? "");
}

export function isoDate(v: unknown): string | null {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v as string);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
