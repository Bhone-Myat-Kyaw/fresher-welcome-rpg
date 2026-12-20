import { forwardRef } from "react";
import { cn } from "@/shared/lib/cn";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        "w-full rounded-none border-2 border-border bg-background px-3 py-2 text-sm",
        "text-foreground placeholder:text-muted-foreground",
        "focus:border-primary focus:outline-none disabled:opacity-50",
        "min-h-20 resize-y",
        className,
      )}
      {...rest}
    />
  );
});
