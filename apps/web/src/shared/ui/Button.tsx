import { forwardRef } from "react";
import { cn } from "@/shared/lib/cn";
import { Spinner } from "./Spinner";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
};

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-none border-2 font-medium " +
  "transition-transform active:translate-x-[2px] active:translate-y-[2px] " +
  "disabled:pointer-events-none disabled:opacity-50";

const VARIANT: Record<Variant, string> = {
  primary:
    "border-border bg-primary text-primary-foreground shadow-pixel " +
    "hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none",
  secondary:
    "border-border bg-secondary text-secondary-foreground shadow-pixel " +
    "hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none",
  ghost: "border-transparent bg-transparent text-foreground hover:bg-muted",
  danger:
    "border-border bg-destructive text-destructive-foreground shadow-pixel " +
    "hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none",
};

const SIZE: Record<Size, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      loading,
      disabled,
      className,
      children,
      ...rest
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={rest.type ?? "button"}
        disabled={disabled || loading}
        className={cn(BASE, VARIANT[variant], SIZE[size], className)}
        {...rest}
      >
        {loading && <Spinner size="sm" />}
        {children}
      </button>
    );
  },
);
