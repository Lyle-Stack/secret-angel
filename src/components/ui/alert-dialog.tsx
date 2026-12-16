import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";
import { cn } from "cn";

import { Frame } from "../frame";
import { OVERLAY, POPUP } from "./dialog";

export const AlertDialog = AlertDialogPrimitive.Root;
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger;
export const AlertDialogClose = AlertDialogPrimitive.Close;

export function AlertDialogContent({
  children,
  className,
  ...props
}: Omit<AlertDialogPrimitive.Popup.Props, "className"> & {
  className?: string;
}) {
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Backdrop className={OVERLAY} />
      <AlertDialogPrimitive.Popup
        className={cn(POPUP, "max-w-100", className)}
        data-slot="alert-dialog-content"
        {...props}
      >
        <Frame className="text-primary" />
        {children}
      </AlertDialogPrimitive.Popup>
    </AlertDialogPrimitive.Portal>
  );
}

export function AlertDialogTitle(
  props: Omit<AlertDialogPrimitive.Title.Props, "className">
) {
  return (
    <AlertDialogPrimitive.Title
      className="text-lg font-bold wrap-anywhere"
      data-slot="alert-dialog-title"
      {...props}
    />
  );
}

export function AlertDialogDescription(
  props: Omit<AlertDialogPrimitive.Description.Props, "className">
) {
  return (
    <AlertDialogPrimitive.Description
      className="min-h-0 overflow-y-auto"
      data-slot="alert-dialog-description"
      // It may hold more than one paragraph.
      render={<div />}
      {...props}
    />
  );
}
