import { Button, Form, Modal } from "@heroui/react";
import { useId } from "react";
import type { ComponentProps, ReactNode } from "react";

import { Frame } from "./frame";

/**
 * A form over the page, mounted while it is open. It closes only once saving
 * worked, so a refusal never loses what was typed.
 */
export function FormModal({
  action = "儲存",
  children,
  errors,
  isBusy,
  isDanger = false,
  onClose,
  onSave,
  title,
}: {
  action?: string;
  children: ReactNode;
  /** What the server refused, by field name. */
  errors?: ComponentProps<typeof Form>["validationErrors"];
  isBusy: boolean;
  isDanger?: boolean;
  onClose: () => void;
  onSave: () => Promise<boolean>;
  title: string;
}) {
  const id = useId();

  async function submit() {
    if (!isBusy && (await onSave())) {
      onClose();
    }
  }

  return (
    <Modal.Backdrop
      isOpen
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
    >
      <Modal.Container>
        <Modal.Dialog className="sm:max-w-120">
          <Frame className="text-accent" />
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>{title}</Modal.Heading>
          </Modal.Header>
          <Modal.Body className="p-1">
            <Form
              className="flex flex-col gap-4"
              id={id}
              onSubmit={(event) => {
                event.preventDefault();
                void submit();
              }}
              validationErrors={errors}
            >
              {children}
            </Form>
          </Modal.Body>
          <Modal.Footer>
            <Button slot="close" variant="tertiary">
              取消
            </Button>
            <Button
              form={id}
              isPending={isBusy}
              type="submit"
              variant={isDanger ? "danger" : "primary"}
            >
              {action}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
