import { Button, Modal } from "@heroui/react";
import type { ReactNode } from "react";

/**
 * A form over the page. It closes only once saving worked, so a refusal never
 * loses what was typed.
 */
export function FormModal({
  children,
  isBusy,
  isOpen,
  isReady,
  onClose,
  onSave,
  title,
}: {
  children: ReactNode;
  isBusy: boolean;
  isOpen: boolean;
  isReady: boolean;
  onClose: () => void;
  onSave: () => Promise<boolean>;
  title: string;
}) {
  return (
    <Modal.Backdrop
      isOpen={isOpen}
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
    >
      <Modal.Container>
        <Modal.Dialog className="sm:max-w-120">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>{title}</Modal.Heading>
          </Modal.Header>
          <Modal.Body className="flex flex-col gap-4 p-1">
            {children}
          </Modal.Body>
          <Modal.Footer>
            <Button onPress={onClose} variant="tertiary">
              取消
            </Button>
            <Button
              isDisabled={!isReady}
              isPending={isBusy}
              onPress={() => {
                void onSave().then((isSaved) => {
                  if (isSaved) {
                    onClose();
                  }
                  return isSaved;
                });
              }}
            >
              儲存
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
