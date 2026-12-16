import { Field as FieldPrimitive } from "@base-ui/react/field";
import { cn } from "cn";
import type { ComponentProps } from "react";

// 16px at least: with less, an iPhone zooms in on what is being typed.
export const INPUT =
  "w-full min-w-0 border border-input bg-field px-3 text-base outline-none placeholder:text-muted-foreground/80 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 data-invalid:border-destructive data-invalid:ring-destructive";

/** Inside a `Field` it knows its label, its hint and its error. */
export function Input({
  className,
  ...props
}: Omit<FieldPrimitive.Control.Props, "className"> & { className?: string }) {
  return (
    <FieldPrimitive.Control
      className={cn(INPUT, "h-10 read-only:text-muted-foreground", className)}
      data-slot="input"
      {...props}
    />
  );
}

export function Textarea({
  className,
  onValueChange,
  rows,
  ...props
}: Pick<
  FieldPrimitive.Control.Props,
  "disabled" | "onValueChange" | "placeholder" | "value"
> &
  Pick<ComponentProps<"textarea">, "rows"> & { className?: string }) {
  return (
    <FieldPrimitive.Control
      className={cn(INPUT, "py-2", className)}
      data-slot="textarea"
      onValueChange={onValueChange}
      render={<textarea rows={rows} />}
      {...props}
    />
  );
}
