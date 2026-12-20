import { cn } from "@/shared/lib/cn";

export function Spinner({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sizeClass = { sm: "h-3 w-3", md: "h-5 w-5", lg: "h-8 w-8" }[size];
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn(
        "inline-block animate-spin border-2 border-current border-t-transparent",
        sizeClass,
      )}
    />
  );
}
