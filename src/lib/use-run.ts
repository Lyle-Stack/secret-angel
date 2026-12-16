import { toast } from "@heroui/react";
import { useState } from "react";

import { messageOf } from "./errors";

/**
 * Runs what a button does: one at a time, and a refusal is told in a toast.
 * Answers whether it worked, so a form keeps what was typed when it did not.
 */
export function useRun() {
  const [isBusy, setIsBusy] = useState(false);

  async function run(
    action: () => Promise<unknown>,
    done?: string
  ): Promise<boolean> {
    let isDone = true;
    setIsBusy(true);
    try {
      await action();
    } catch (error) {
      isDone = false;
      toast.danger(messageOf(error));
    }
    setIsBusy(false);
    if (isDone && done !== undefined) {
      toast.success(done);
    }
    return isDone;
  }

  return { isBusy, run };
}
