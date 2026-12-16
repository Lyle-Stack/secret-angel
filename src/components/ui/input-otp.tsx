import { cn } from "cn";
import { OTPInput, OTPInputContext } from "input-otp";
import { use } from "react";
import type { ComponentProps } from "react";

/** One real input under boxes that only show it, so pasting works. */
export function InputOTP({
  children,
  ...props
}: Omit<ComponentProps<typeof OTPInput>, "children" | "render"> & {
  children: React.ReactNode;
}) {
  return (
    <OTPInput
      containerClassName="flex items-center gap-2"
      data-slot="input-otp"
      spellCheck={false}
      {...props}
    >
      {children}
    </OTPInput>
  );
}

export function InputOTPSlot({
  index,
  isInvalid,
}: {
  index: number;
  isInvalid: boolean;
}) {
  const slot = use(OTPInputContext).slots[index];
  return (
    <div
      className={cn(
        "flex size-12 items-center justify-center border border-input bg-field text-xl",
        slot?.isActive && "border-primary ring-1 ring-primary",
        isInvalid && "border-destructive ring-destructive"
      )}
      data-slot="input-otp-slot"
    >
      {slot?.char}
      {slot?.hasFakeCaret ? (
        <span className="animate-blink text-primary">█</span>
      ) : null}
    </div>
  );
}
