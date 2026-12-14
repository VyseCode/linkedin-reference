interface MediaCardProps {
  kind: "gradient" | "poll" | "article";
  hue: number;
  title: string;
  subtitle: string;
}

export function MediaCard({ kind, hue, title, subtitle }: MediaCardProps) {
  if (kind === "poll") {
    return (
      <div className="overflow-hidden rounded-md border border-border-subtle">
        <div
          className="px-4 py-3 text-white"
          style={{ background: `linear-gradient(120deg, hsl(${hue} 60% 38%), hsl(${(hue + 50) % 360} 65% 28%))` }}
        >
          <p className="text-sm font-semibold">{title || "Community poll"}</p>
          {subtitle ? <p className="mt-0.5 text-xs text-white/80">{subtitle}</p> : null}
        </div>
        <div className="space-y-2 bg-bg-panel px-4 py-3">
          {["Yes — already doing this", "Planning to start soon", "Not yet, but interested"].map((label, i) => (
            <div key={label} className="relative overflow-hidden rounded-full border border-border-subtle">
              <div
                className="absolute inset-y-0 left-0 bg-accent-soft"
                style={{ width: `${[58, 27, 15][i]}%` }}
                aria-hidden="true"
              />
              <div className="relative flex items-center justify-between px-3 py-1.5 text-xs font-medium text-text-primary">
                <span>{label}</span>
                <span className="text-text-secondary">{[58, 27, 15][i]}%</span>
              </div>
            </div>
          ))}
          <p className="text-[11px] text-text-muted">1,284 votes · Poll closes in 3 days</p>
        </div>
      </div>
    );
  }

  if (kind === "article") {
    return (
      <a
        href="#"
        onClick={(e) => e.preventDefault()}
        className="block overflow-hidden rounded-md border border-border-subtle transition-colors hover:bg-bg-hover"
        aria-label={title || "Article"}
      >
        <div
          className="flex h-28 items-end px-4 pb-3 text-white"
          style={{ background: `linear-gradient(120deg, hsl(${hue} 55% 42%), hsl(${(hue + 60) % 360} 60% 30%))` }}
        >
          <p className="text-base font-semibold leading-snug">{title || "Untitled article"}</p>
        </div>
        <div className="bg-bg-hover px-4 py-2.5">
          <p className="truncate text-sm font-medium text-text-primary">{subtitle || "Read the full story"}</p>
          <p className="text-xs text-text-muted">profbridge.example · 4 min read</p>
        </div>
      </a>
    );
  }

  return (
    <div
      className="flex h-44 flex-col items-start justify-end rounded-md px-5 pb-4 text-white"
      style={{ background: `linear-gradient(135deg, hsl(${hue} 65% 45%), hsl(${(hue + 70) % 360} 70% 30%))` }}
      role="img"
      aria-label={title || "Post media"}
    >
      <p className="text-lg font-bold leading-snug">{title || "Shared media"}</p>
      {subtitle ? <p className="mt-1 text-sm text-white/85">{subtitle}</p> : null}
    </div>
  );
}
