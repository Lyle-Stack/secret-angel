import { useRef, useState } from "react";
import { toast } from "sonner";

import { messageOf } from "../lib/errors";
import { ImageError } from "../lib/image";
import { Button } from "./ui/button";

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
  const input = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"preparing" | "sending" | null>(null);

  async function send(file: File) {
    try {
      setStep("preparing");
      const bytes = await prepare(file);
      setStep("sending");
      await onSend(bytes);
      toast.success("圖片已更新");
    } catch (error) {
      toast.error(
        error instanceof ImageError
          ? IMAGE_ERRORS[error.reason]
          : messageOf(error)
      );
    }
    setStep(null);
  }

  return (
    <>
      <input
        accept="image/*"
        aria-label={label}
        hidden
        onChange={(event) => {
          const [file] = event.target.files ?? [];
          // Else the same picture could not be chosen a second time.
          event.target.value = "";
          if (file) {
            void send(file);
          }
        }}
        ref={input}
        type="file"
      />
      <Button
        isPending={step !== null}
        onClick={() => input.current?.click()}
        size="sm"
        variant="secondary"
      >
        {step === null
          ? label
          : { preparing: "處理中…", sending: "上傳中…" }[step]}
      </Button>
    </>
  );
}
