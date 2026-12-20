import { forwardRef } from "react";
import { cn } from "@/shared/lib/cn";

export const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(function Input({ className, ...rest }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        "h-10 w-full rounded-none border-2 border-border bg-background px-3 text-sm",
        "text-foreground placeholder:text-muted-foreground",
        "focus:border-primary focus:outline-none disabled:opacity-50",
        className,
      )}
      {...rest}
    />
  );
});
