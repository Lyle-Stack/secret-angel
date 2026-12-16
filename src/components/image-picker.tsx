import { DropZone } from "@heroui-pro/react";
import { toast } from "@heroui/react";
import { useState } from "react";

import { messageOf } from "../lib/errors";
import { ImageError } from "../lib/image";

const IMAGE_ERRORS = {
  "cannot-read": "無法讀取這張圖片，請換一張",
  "too-large": "這張圖片太大，請換一張",
} as const;

/** Picks a picture, makes it small and sends it. */
export function ImagePicker({
  label,
  onSend,
  prepare,
}: {
  label: string;
  onSend: (bytes: ArrayBuffer) => Promise<unknown>;
  prepare: (file: File) => Promise<ArrayBuffer>;
}) {
  const [step, setStep] = useState<"preparing" | "sending" | null>(null);

  async function send(file: File) {
    try {
      setStep("preparing");
      const bytes = await prepare(file);
      setStep("sending");
      await onSend(bytes);
      toast.success("圖片已更新");
    } catch (error) {
      toast.danger(
        error instanceof ImageError
          ? IMAGE_ERRORS[error.reason]
          : messageOf(error)
      );
    }
    setStep(null);
  }

  return (
    <DropZone>
      <DropZone.Input
        accept="image/*"
        aria-label={label}
        onSelect={([file]) => {
          if (file) {
            void send(file);
          }
        }}
      />
      <DropZone.Trigger className="mt-0 h-8 md:h-8" isDisabled={step !== null}>
        {step === null
          ? label
          : { preparing: "處理中…", sending: "上傳中…" }[step]}
      </DropZone.Trigger>
    </DropZone>
  );
}
