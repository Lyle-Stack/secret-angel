import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";

export const RadioGroup = RadioGroupPrimitive;

/** A whole box to press, with `( )` or `(x)` at its end. */
export function RadioCard({
  children,
  ...props
}: Omit<RadioPrimitive.Root.Props, "className">) {
  return (
    <RadioPrimitive.Root
      className="flex min-w-0 cursor-pointer items-center gap-2 border border-input bg-card p-2 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-checked:border-primary data-checked:bg-accent data-disabled:cursor-not-allowed data-disabled:opacity-50"
      data-slot="radio-card"
      {...props}
    >
      {children}
      <span aria-hidden className="shrink-0 whitespace-pre text-primary">
        (
        <RadioPrimitive.Indicator
          className="data-unchecked:invisible"
          keepMounted
        >
          x
        </RadioPrimitive.Indicator>
        )
      </span>
    </RadioPrimitive.Root>
  );
}
