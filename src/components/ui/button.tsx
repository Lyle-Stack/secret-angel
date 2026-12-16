import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";

export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
  {
    defaultVariants: { size: "default", variant: "default" },
    variants: {
      size: {
        default: "h-10 gap-1 px-3 brackets",
        icon: "size-9",
        lg: "h-12 gap-1 px-4 text-lg brackets",
        sm: "h-9 gap-1 px-2 text-sm brackets",
      },
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/85",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/85",
        ghost: "text-foreground hover:bg-accent aria-expanded:bg-accent",
        outline:
          "text-primary ring-1 ring-input ring-inset hover:bg-accent aria-expanded:bg-accent",
        secondary: "bg-accent text-foreground hover:bg-accent/75",
      },
    },
  }
);

export function Button({
  className,
  disabled,
  isPending = false,
  size,
  variant,
  ...props
}: Omit<ButtonPrimitive.Props, "className"> &
  VariantProps<typeof buttonVariants> & {
    className?: string;
    /** Its work is under way: it cannot be pressed, and keeps the focus. */
    isPending?: boolean;
  }) {
  return (
    <ButtonPrimitive
      aria-busy={isPending || undefined}
      className={cn(buttonVariants({ className, size, variant }))}
      data-slot="button"
      disabled={disabled || isPending}
      focusableWhenDisabled={isPending}
      {...props}
    />
  );
}
