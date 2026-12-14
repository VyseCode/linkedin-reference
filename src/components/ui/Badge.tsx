import type { ReactNode } from "react";

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "success" | "gold" | "danger";
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-bg-hover text-text-secondary",
    accent: "bg-accent-soft text-accent",
    success: "bg-success/10 text-success",
    gold: "bg-gold/15 text-gold",
    danger: "bg-danger/10 text-danger",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}
