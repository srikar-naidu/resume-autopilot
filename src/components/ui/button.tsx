import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold tracking-tight transition-[transform,background-color,border-color,box-shadow,color,filter] duration-200 ease-out active:scale-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/55 disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        default:
          "bg-accent text-accent-ink shadow-[0_8px_24px_-10px_var(--accent)] hover:bg-accent-hover hover:shadow-[0_12px_32px_-10px_var(--accent)]",
        secondary:
          "border border-border-strong bg-surface/60 text-text backdrop-blur-md hover:border-accent/40 hover:bg-surface-2",
        outline: "border border-accent/40 text-accent hover:bg-accent/10",
        ghost: "text-muted hover:bg-surface-2 hover:text-text",
        danger: "bg-danger text-[#240705] hover:brightness-110",
      },
      size: {
        default: "h-9 px-4",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-11 px-6 text-[15px]",
        icon: "h-9 w-9 px-0",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { buttonVariants };
