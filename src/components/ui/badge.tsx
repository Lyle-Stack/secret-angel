import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { ComponentProps } from "react";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center text-sm font-medium whitespace-nowrap brackets",
  {
    defaultVariants: { variant: "default" },
    variants: {
      variant: {
        default: "text-muted-foreground",
        destructive: "text-destructive",
        primary: "text-primary",
        success: "text-success",
        warning: "text-warning",
      },
    },
  }
);

/** A state, as `[ 開放中 ]`. */
export function Badge({
  className,
  variant,
  ...props
}: ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      className={cn(badgeVariants({ variant }), className)}
      data-slot="badge"
      {...props}
    />
  );
}
