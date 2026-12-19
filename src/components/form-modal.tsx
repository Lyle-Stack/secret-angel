import { useId } from "react";
import type { ReactNode } from "react";

import { Button } from "./ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "./ui/dialog";
import { Form } from "./ui/field";

/**
 * A form over the page, mounted while it is open. It closes only once saving
 * worked, so a refusal never loses what was typed, and neither does a press
 * beside it.
 */
export function FormModal({
  action = "儲存",
  children,
  errors,
  isBusy,
  isDanger = false,
  isDisabled = false,
  onClose,
  onSave,
  title,
}: {
  action?: string;
  children: ReactNode;
  /** What the server refused, by field name. */
  errors?: Record<string, string>;
  isBusy: boolean;
  isDanger?: boolean;
  /** Nothing to save yet. */
  isDisabled?: boolean;
  onClose: () => void;
  onSave: () => Promise<boolean>;
  title: string;
}) {
  const id = useId();

  async function submit() {
    if (!isBusy && !isDisabled && (await onSave())) {
      onClose();
    }
  }

  return (
    <Dialog
      disablePointerDismissal
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      open
    >
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogBody>
          <Form
            className="flex flex-col gap-4"
            errors={errors}
            id={id}
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            {children}
          </Form>
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>取消</DialogClose>
          <Button
            disabled={isDisabled}
            form={id}
            isPending={isBusy}
            type="submit"
            variant={isDanger ? "destructive" : "default"}
          >
            {action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
