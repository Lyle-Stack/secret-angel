import { InputOTP, Label, REGEXP_ONLY_DIGITS } from "@heroui/react";
import { useId } from "react";

import { PIN_LENGTH } from "../../shared/limits";

export function PinInput({
  isInvalid,
  onChange,
  value,
}: {
  isInvalid: boolean;
  onChange: (value: string) => void;
  value: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>4 碼密碼</Label>
      <InputOTP
        autoComplete="off"
        id={id}
        isInvalid={isInvalid}
        maxLength={PIN_LENGTH}
        onChange={onChange}
        pattern={REGEXP_ONLY_DIGITS}
        value={value}
      >
        <InputOTP.Group>
          <InputOTP.Slot index={0} />
          <InputOTP.Slot index={1} />
          <InputOTP.Slot index={2} />
          <InputOTP.Slot index={3} />
        </InputOTP.Group>
      </InputOTP>
    </div>
  );
}
