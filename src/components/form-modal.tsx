import { useEffect, useId, useRef } from "react";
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
 *
 * `isKeptWhileBusy` is for a form that saves in several calls: it cannot be
 * left until the last one ended, so what it tells is the whole outcome. Any
 * other form can be left while it saves, which matters when the connection is
 * gone and saving does not end.
 */
export function FormModal({
  action = "儲存",
  children,
  errors,
  isBusy,
  isDanger = false,
  isDisabled = false,
  isKeptWhileBusy = false,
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
  isKeptWhileBusy?: boolean;
  onClose: () => void;
  onSave: () => Promise<boolean>;
  title: string;
}) {
  const id = useId();
  const isKept = isKeptWhileBusy && isBusy;

  // It can be left while it saves. What ends then may not close the next form.
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  async function submit() {
    if (!isBusy && !isDisabled && (await onSave()) && isOpen.current) {
      onClose();
    }
  }

  return (
    <Dialog
      disablePointerDismissal
      onOpenChange={(open) => {
        if (!open && !isKept) {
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
          <DialogClose disabled={isKept} render={<Button variant="ghost" />}>
            取消
          </DialogClose>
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
