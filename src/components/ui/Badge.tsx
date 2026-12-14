import { cn } from "@/lib/utils/format";

type Tone = "navy" | "blue" | "maroon" | "gold" | "green" | "amber" | "red" | "slate" | "purple";

const TONE_MAP: Record<Tone, string> = {
  navy: "bg-[#4a0717] text-white",
  maroon: "bg-[#fdf2f4] text-[#7a0d27] border border-[#e7c5ce]",
  gold: "bg-[#fef7e5] text-[#8a5d07] border border-[#edd086]",
  blue: "bg-[#fdf2f4] text-[#7a0d27] border border-[#e7c5ce]",
  green: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border border-amber-200",
  red: "bg-rose-50 text-rose-700 border border-rose-200",
  slate: "bg-[#f5eff0] text-[#4b383d] border border-[#e6d8db]",
  purple: "bg-violet-50 text-violet-700 border border-violet-200",
};

export function Badge({
  children,
  tone = "slate",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        TONE_MAP[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
