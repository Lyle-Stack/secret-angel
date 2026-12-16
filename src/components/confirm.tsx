import { AlertDialog, Button } from "@heroui/react";
import type { ReactNode } from "react";

/** Asks before doing something that cannot be taken back. */
export function Confirm({
  action,
  children,
  isDanger = false,
  onConfirm,
  title,
  trigger,
}: {
  action: string;
  children: ReactNode;
  isDanger?: boolean;
  onConfirm: () => void;
  title: string;
  /** A HeroUI button. */
  trigger: ReactNode;
}) {
  return (
    <AlertDialog>
      {trigger}
      <AlertDialog.Backdrop>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-100">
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
    </AlertDialog>
  );
}
