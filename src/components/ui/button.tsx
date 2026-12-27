import type { ComponentProps } from "react";
import { cn } from "../../lib/utils";

const variants = {
  default: "bg-primary text-primary-foreground hover:bg-primary/90",
  secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
  outline:
    "border border-border bg-background hover:bg-accent hover:text-accent-foreground",
  ghost: "hover:bg-accent hover:text-accent-foreground",
} as const;

export function Button({
  className,
  variant = "default",
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof variants }) {
  // cn() here is plain concatenation (no tailwind-merge), so a caller class
  // like px-0 would sit beside the base px-4 and the winner would depend on
  // stylesheet order. Drop base/variant classes the caller overrides.
  const extra = className ?? "";
  const overridesPx = /(?:^|\s)(?:[\w-]+:)*px-/.test(extra);
  const overridesHoverBg = /(?:^|\s)hover:bg-/.test(extra);
  const overridesHoverText = /(?:^|\s)hover:text-/.test(extra);
  const variantClasses = variants[variant]
    .split(" ")
    .filter(
      (cls) =>
        !(overridesHoverBg && cls.startsWith("hover:bg-")) &&
        !(overridesHoverText && cls.startsWith("hover:text-")),
    )
    .join(" ");
  return (
    <button
      data-slot="button"
      type={type}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-none text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0",
        overridesPx ? "" : "px-4",
        variantClasses,
        className,
      )}
      {...props}
    />
  );
}
