import { useId } from "react";

import { PIN_LENGTH } from "../../shared/limits";
import { LABEL } from "./ui/field";
import { InputOTP, InputOTPSlot } from "./ui/input-otp";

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
    <div className="flex flex-col gap-1.5">
      <label className={LABEL} htmlFor={id}>
        4 碼密碼
      </label>
      <InputOTP
        aria-invalid={isInvalid}
        autoComplete="off"
        id={id}
        inputMode="numeric"
        maxLength={PIN_LENGTH}
        onChange={onChange}
        pattern="^\d+$"
        value={value}
      >
        {Array.from({ length: PIN_LENGTH }, (_, index) => (
          <InputOTPSlot index={index} isInvalid={isInvalid} key={index} />
        ))}
      </InputOTP>
    </div>
  );
}
