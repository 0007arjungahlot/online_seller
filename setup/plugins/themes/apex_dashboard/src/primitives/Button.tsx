import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "./utils";

const buttonVariants = cva(
  [
    "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)] focus-visible:ring-offset-2",
    "disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer",
  ].join(" "),
  {
    variants: {
      variant: {
        default: [
          "bg-[var(--color-primary)] text-[var(--color-primary-foreground)]",
          "hover:bg-[color-mix(in_srgb,var(--color-primary)_90%,transparent)]",
          "shadow-xs",
        ].join(" "),
        secondary: [
          "bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]",
          "hover:bg-[color-mix(in_srgb,var(--color-secondary)_80%,transparent)]",
        ].join(" "),
        outline: [
          "border border-[var(--color-border)] bg-transparent text-[var(--color-foreground)]",
          "hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-foreground)]",
        ].join(" "),
        ghost: [
          "text-[var(--color-foreground)]",
          "hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-foreground)]",
        ].join(" "),
        destructive: [
          "bg-[var(--color-destructive)] text-[var(--color-destructive-foreground)]",
          "hover:bg-[color-mix(in_srgb,var(--color-destructive)_90%,transparent)]",
          "shadow-xs",
        ].join(" "),
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
