import { cn } from "@/lib/utils";

const TONES = {
  default: "border-border-strong bg-surface-2 text-muted",
  accent: "border-accent/25 bg-accent/10 text-accent",
  success: "border-success/25 bg-success/10 text-success",
  warning: "border-warning/25 bg-warning/10 text-warning",
  danger: "border-danger/25 bg-danger/10 text-danger",
  info: "border-info/25 bg-info/10 text-info",
} as const;

export function Badge({
  className,
  tone = "default",
  dot = false,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: keyof typeof TONES;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-tight",
        TONES[tone],
        className,
      )}
      {...props}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden /> : null}
      {props.children}
    </span>
  );
}
