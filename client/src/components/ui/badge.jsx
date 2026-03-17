import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "../../lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold font-mono uppercase tracking-wider transition-colors",
  {
    variants: {
      variant: {
        default:  "bg-[var(--accent)]/10 text-accent border border-[var(--accent)]/20",
        muted:    "bg-[var(--surf)] text-muted border border-[var(--border)]",
        success:  "bg-[var(--green)]/10 text-green border border-[var(--green)]/20",
        warning:  "bg-[var(--amber)]/10 text-amber border border-[var(--amber)]/20",
        danger:   "bg-[var(--red)]/10 text-red border border-[var(--red)]/20",
        purple:   "bg-[var(--purple)]/10 text-purple border border-[var(--purple)]/20",
        p1:       "bg-[var(--p1)]/10 text-p1 border border-[var(--p1)]/20",
        p2:       "bg-[var(--p2)]/10 text-p2 border border-[var(--p2)]/20",
        p3:       "bg-[var(--p3)]/10 text-p3 border border-[var(--p3)]/20",
        p4:       "bg-[var(--p4)]/10 text-p4 border border-[var(--p4)]/20",
        p5:       "bg-[var(--p5)]/10 text-p5 border border-[var(--p5)]/20",
        p6:       "bg-[var(--p6)]/10 text-p6 border border-[var(--p6)]/20",
        p7:       "bg-[var(--p7)]/10 text-p7 border border-[var(--p7)]/20",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

const Badge = React.forwardRef(({ className, variant, ...props }, ref) => (
  <span ref={ref} className={cn(badgeVariants({ variant }), className)} {...props} />
));
Badge.displayName = "Badge";

export { Badge, badgeVariants };
