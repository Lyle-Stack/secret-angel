import type { ReactElement, ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./ui/alert-dialog";
import { Button } from "./ui/button";
import { DialogFooter } from "./ui/dialog";

/** Asks before doing something that cannot be taken back. */
export function Confirm({
  action,
  children,
  isDanger = false,
  onClose,
  onConfirm,
  title,
  trigger,
}: {
  action: string;
  children: ReactNode;
  isDanger?: boolean;
  /** Instead of a trigger: it is open for as long as it is mounted. */
  onClose?: () => void;
  onConfirm: () => void;
  title: string;
  /** A `Button`. */
  trigger?: ReactElement;
}) {
  const opened = onClose
    ? {
        onOpenChange: (isOpen: boolean) => {
          if (!isOpen) {
            onClose();
          }
        },
        open: true,
      }
    : {};
  return (
    <AlertDialog {...opened}>
      {trigger ? <AlertDialogTrigger render={trigger} /> : null}
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{children}</AlertDialogDescription>
        <DialogFooter>
          <AlertDialogClose render={<Button variant="ghost" />}>
            取消
          </AlertDialogClose>
          <AlertDialogClose
            onClick={onConfirm}
            render={<Button variant={isDanger ? "destructive" : "default"} />}
          >
            {action}
          </AlertDialogClose>
        </DialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
