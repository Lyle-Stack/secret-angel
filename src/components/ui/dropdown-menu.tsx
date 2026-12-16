import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { cn } from "cn";

export const DropdownMenu = MenuPrimitive.Root;
export const DropdownMenuTrigger = MenuPrimitive.Trigger;

export function DropdownMenuContent({ children }: MenuPrimitive.Popup.Props) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        align="end"
        className="z-50 outline-none"
        sideOffset={4}
      >
        <MenuPrimitive.Popup
          className="max-h-(--available-height) min-w-36 overflow-y-auto border border-primary bg-popover outline-none"
          data-slot="dropdown-menu-content"
        >
          {children}
        </MenuPrimitive.Popup>
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

export function DropdownMenuItem({
  variant = "default",
  ...props
}: Omit<MenuPrimitive.Item.Props, "className"> & {
  variant?: "default" | "destructive";
}) {
  return (
    <MenuPrimitive.Item
      className={cn(
        "flex min-h-10 cursor-pointer items-center px-3 outline-none data-highlighted:bg-accent",
        variant === "destructive" && "text-destructive"
      )}
      data-slot="dropdown-menu-item"
      {...props}
    />
  );
}
