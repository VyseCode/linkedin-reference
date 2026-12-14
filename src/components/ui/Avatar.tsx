import { initials } from "@/lib/initials";

interface AvatarProps {
  name: string;
  hue?: number;
  size?: number;
  openToWork?: boolean;
  className?: string;
}

export function Avatar({ name, hue = 210, size = 48, openToWork, className = "" }: AvatarProps) {
  const fontSize = Math.max(11, Math.round(size * 0.38));
  return (
    <span
      className={`relative inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white ${className}`}
      style={{
        width: size,
        height: size,
        fontSize,
        background: `linear-gradient(135deg, hsl(${hue} 55% 45%), hsl(${(hue + 40) % 360} 60% 32%))`,
      }}
      aria-hidden="true"
    >
      {initials(name)}
      {openToWork ? (
        <span
          className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-success text-[8px] font-bold text-white"
          title="Open to work"
        >
          #
        </span>
      ) : null}
    </span>
  );
}
