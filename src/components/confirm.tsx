import { AlertDialog, Button } from "@heroui/react";
import type { ReactNode } from "react";

import { Frame } from "./frame";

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
  /** A HeroUI button. */
  trigger?: ReactNode;
}) {
  const overlay = onClose
    ? {
        isOpen: true,
        onOpenChange: (isOpen: boolean) => {
          if (!isOpen) {
            onClose();
          }
        },
      }
    : {};
  const dialog = (
    <AlertDialog.Backdrop {...overlay}>
      <AlertDialog.Container>
        <AlertDialog.Dialog className="sm:max-w-100">
          <Frame className="text-accent" />
          <AlertDialog.Header>
            <AlertDialog.Icon status={isDanger ? "danger" : "accent"} />
            <AlertDialog.Heading>{title}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>{children}</AlertDialog.Body>
          <AlertDialog.Footer>
            <Button slot="close" variant="tertiary">
              取消
            </Button>
            <Button
              onPress={onConfirm}
              slot="close"
              variant={isDanger ? "danger" : "primary"}
            >
              {action}
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
  return onClose ? (
    dialog
  ) : (
    <AlertDialog>
      {trigger}
      {dialog}
    </AlertDialog>
  );
}
