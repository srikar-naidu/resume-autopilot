import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold tracking-tight transition-[transform,background-color,border-color,box-shadow,color,filter] duration-200 ease-out active:scale-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/55 disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        default:
          "bg-accent text-accent-ink shadow-[0_10px_30px_-10px_var(--accent)] hover:bg-accent-hover hover:shadow-[0_16px_44px_-10px_var(--accent)]",
        secondary:
          "border border-border-strong bg-surface/60 text-text backdrop-blur-md hover:border-accent/45 hover:bg-surface-2 hover:text-text",
        outline: "border border-accent/45 text-accent hover:bg-accent/10",
        ghost: "text-muted hover:bg-surface-2 hover:text-text",
        danger: "bg-danger text-[#1f0a0a] hover:brightness-110",
      },
      size: {
        default: "h-10 px-5",
        sm: "h-9 px-4 text-xs",
        lg: "h-12 px-7 text-[15px]",
        icon: "h-10 w-10 px-0",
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
