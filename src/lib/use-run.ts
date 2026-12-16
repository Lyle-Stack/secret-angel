import { toast } from "@heroui/react";
import { useState } from "react";

import type { ErrorCode } from "../../shared/errors";
import { codeOf, messageOf } from "./errors";

/**
 * Runs what a button does: one at a time, and a refusal is told in a toast.
 * Answers whether it worked, so a form keeps what was typed when it did not.
 *
 * `fields` says which refusals belong to a field of the form around it. Those
 * come back in `errors`, for `Form`, and not in a toast.
 */
export function useRun(fields: Partial<Record<ErrorCode, string>> = {}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isBusy, setIsBusy] = useState(false);

  async function run(
    action: () => Promise<unknown>,
    done?: string
  ): Promise<boolean> {
    let isDone = true;
    setIsBusy(true);
    setErrors({});
    try {
      await action();
    } catch (error) {
      isDone = false;
      const code = codeOf(error);
      const field = code && fields[code];
      if (field) {
        setErrors({ [field]: messageOf(error) });
      } else {
        toast.danger(messageOf(error));
      }
    }
    setIsBusy(false);
    if (isDone && done !== undefined) {
      toast.success(done);
    }
    return isDone;
  }

  return { errors, isBusy, run };
}
