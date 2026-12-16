import { Field as FieldPrimitive } from "@base-ui/react/field";
import { Form as FormPrimitive } from "@base-ui/react/form";
import { cn } from "cn";

/** Refuses to be sent while a field is wrong, and goes to the first of them. */
export const Form = FormPrimitive;

export function Field({
  className,
  ...props
}: Omit<FieldPrimitive.Root.Props, "className"> & { className?: string }) {
  return (
    <FieldPrimitive.Root
      className={cn("flex w-full min-w-0 flex-col gap-1.5", className)}
      data-slot="field"
      {...props}
    />
  );
}

export const LABEL = "text-sm font-medium data-disabled:opacity-50";

export function FieldLabel(
  props: Omit<FieldPrimitive.Label.Props, "className">
) {
  return (
    <FieldPrimitive.Label
      className={LABEL}
      data-slot="field-label"
      {...props}
    />
  );
}

export const HINT = "text-sm text-muted-foreground";

/** Gives way to the error, so that what is below does not move. */
export function FieldDescription(
  props: Omit<FieldPrimitive.Description.Props, "className">
) {
  return (
    <FieldPrimitive.Description
      className={cn(HINT, "data-invalid:hidden")}
      data-slot="field-description"
      {...props}
    />
  );
}

export function FieldError(
  props: Omit<FieldPrimitive.Error.Props, "className">
) {
  return (
    <FieldPrimitive.Error
      className="text-sm text-destructive"
      data-slot="field-error"
      {...props}
    />
  );
}
