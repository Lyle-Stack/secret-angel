import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";

/** `[ ]`, and `[x]` */
export function Checkbox(
  props: Omit<CheckboxPrimitive.Root.Props, "children" | "className">
) {
  return (
    <CheckboxPrimitive.Root
      className="inline-flex shrink-0 cursor-pointer whitespace-pre text-primary outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-disabled:opacity-50"
      data-slot="checkbox"
      {...props}
    >
      [
      <CheckboxPrimitive.Indicator
        className="data-unchecked:invisible"
        keepMounted
      >
        x
      </CheckboxPrimitive.Indicator>
      ]
    </CheckboxPrimitive.Root>
  );
}
