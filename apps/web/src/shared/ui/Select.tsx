import { forwardRef } from "react";
import { cn } from "@/shared/lib/cn";

export const Select = forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, children, ...rest }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        "h-10 w-full rounded-none border-2 border-border bg-background px-3 text-sm",
        "text-foreground focus:border-primary focus:outline-none disabled:opacity-50",
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  );
});
