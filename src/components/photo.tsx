import { Modal } from "@heroui/react";

/** A picture that opens large. */
export function Photo({
  alt,
  isThumbnail = false,
  url,
}: {
  alt: string;
  isThumbnail?: boolean;
  url: string;
}) {
  return (
    <Modal>
      <Modal.Trigger aria-label={`放大${alt}`} className="cursor-zoom-in">
        <img
          alt={alt}
          className={
            isThumbnail
              ? "size-12 rounded-lg object-cover"
              : "max-h-80 max-w-full rounded-xl"
          }
          src={url}
        />
      </Modal.Trigger>
      <Modal.Backdrop>
        <Modal.Container size="cover">
          <Modal.Dialog aria-label={alt}>
            <Modal.CloseTrigger />
            <Modal.Body className="flex items-center justify-center">
              <img
                alt={alt}
                className="max-h-full max-w-full rounded-xl object-contain"
                src={url}
              />
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
