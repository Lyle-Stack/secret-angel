import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { cn } from "cn";
import type { ComponentProps } from "react";

import { Frame } from "../frame";
import { Button } from "./button";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

/** Also for `AlertDialog`, whose parts only differ in how they close. */
export const OVERLAY =
  "fixed inset-0 z-50 bg-backdrop transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0";
/** Only the body scrolls, so the frame and the buttons stay in sight. */
export const POPUP =
  "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-120 -translate-x-1/2 -translate-y-1/2 flex-col gap-4 bg-popover p-6 text-popover-foreground outline-none transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0";

export function DialogContent({
  children,
  className,
  ...props
}: Omit<DialogPrimitive.Popup.Props, "className"> & { className?: string }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className={OVERLAY} />
      <DialogPrimitive.Popup
        className={cn(POPUP, className)}
        data-slot="dialog-content"
        {...props}
      >
        <Frame className="text-primary" />
        {children}
        <DialogPrimitive.Close
          aria-label="關閉"
          className="absolute top-3 right-3"
          render={
            <Button className="text-foreground" size="icon" variant="ghost" />
          }
        >
          ×
        </DialogPrimitive.Close>
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}

export function DialogTitle({
  className,
  ...props
}: Omit<DialogPrimitive.Title.Props, "className"> & { className?: string }) {
  return (
    <DialogPrimitive.Title
      className={cn("pe-10 text-lg font-bold wrap-anywhere", className)}
      data-slot="dialog-title"
      {...props}
    />
  );
}

export function DialogBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("-mx-2 min-h-0 overflow-y-auto px-2 py-1", className)}
      data-slot="dialog-body"
      {...props}
    />
  );
}

export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-wrap justify-end gap-2", className)}
      data-slot="dialog-footer"
      {...props}
    />
  );
}
