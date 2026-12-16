import { Select as SelectPrimitive } from "@base-ui/react/select";
import { cn } from "cn";

import { INPUT } from "./input";

export const Select = SelectPrimitive.Root;

export function SelectTrigger(
  props: Omit<SelectPrimitive.Trigger.Props, "children" | "className">
) {
  return (
    <SelectPrimitive.Trigger
      className={cn(
        INPUT,
        "flex h-10 cursor-pointer items-center justify-between gap-2 text-start data-disabled:cursor-not-allowed data-disabled:opacity-50"
      )}
      data-slot="select-trigger"
      {...props}
    >
      <SelectPrimitive.Value className="truncate" data-slot="select-value" />
      <SelectPrimitive.Icon className="text-primary">▾</SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export function SelectContent({ children }: SelectPrimitive.List.Props) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        alignItemWithTrigger={false}
        className="z-50 outline-none"
        sideOffset={4}
      >
        <SelectPrimitive.Popup
          className="max-h-(--available-height) max-w-(--available-width) min-w-(--anchor-width) overflow-y-auto border border-primary bg-popover outline-none"
          data-slot="select-content"
        >
          <SelectPrimitive.List>{children}</SelectPrimitive.List>
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

export function SelectItem({
  children,
  ...props
}: Omit<SelectPrimitive.Item.Props, "className">) {
  return (
    <SelectPrimitive.Item
      className="flex min-h-10 cursor-pointer items-center justify-between gap-3 px-3 outline-none data-highlighted:bg-accent data-selected:text-primary"
      data-slot="select-item"
      {...props}
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator>■</SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}
