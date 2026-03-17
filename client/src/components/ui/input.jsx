import * as React from "react";
import { cn } from "../../lib/utils";

const Input = React.forwardRef(({ className, type, ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    className={cn(
      "flex w-full rounded-lg border border-[var(--border)] bg-[var(--surf)] px-3 py-2 text-xs text-label font-sans placeholder:text-muted focus:outline-none focus:border-accent transition-colors disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export { Input };
