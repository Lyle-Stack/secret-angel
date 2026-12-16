import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { ComponentProps } from "react";

const alertVariants = cva(
  "flex w-full flex-col gap-1 border-s-[0.5ch] border-current bg-secondary px-4 py-3",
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

export function Alert({
  className,
  variant,
  ...props
}: ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      className={cn(alertVariants({ variant }), className)}
      data-slot="alert"
      // The others stand on the page from the start, and interrupt nobody.
      role={variant === "destructive" ? "alert" : undefined}
      {...props}
    />
  );
}

export function AlertTitle({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cn("font-medium", className)}
      data-slot="alert-title"
      {...props}
    />
  );
}

export function AlertDescription({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      className={cn("text-sm text-foreground", className)}
      data-slot="alert-description"
      {...props}
    />
  );
}
