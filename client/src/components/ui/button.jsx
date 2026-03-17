import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-xs font-medium font-sans transition-all duration-150 disabled:pointer-events-none disabled:opacity-40 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-transparent border border-[var(--border)] text-muted hover:text-label hover:border-[var(--hborder)]",
        primary:
          "bg-accent text-bg border border-transparent hover:opacity-90",
        ghost:
          "bg-transparent border border-transparent text-muted hover:bg-[var(--surf)] hover:text-label",
        accent:
          "bg-[var(--accent)]/10 border border-[var(--accent)]/30 text-accent hover:bg-[var(--accent)]/20",
        destructive:
          "bg-transparent border border-[var(--red)]/30 text-red hover:bg-[var(--red)]/10",
        active:
          "bg-[var(--purple)]/10 border border-[var(--purple)]/40 text-purple hover:bg-[var(--purple)]/20",
      },
      size: {
        default: "px-3.5 py-2",
        sm:      "px-2.5 py-1.5",
        lg:      "px-5 py-2.5 text-sm",
        icon:    "p-2",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp ref={ref} className={cn(buttonVariants({ variant, size, className }))} {...props} />;
});
Button.displayName = "Button";

export { Button, buttonVariants };
