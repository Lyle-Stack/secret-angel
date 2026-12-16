import { Button, Input, Label, TextField } from "@heroui/react";
import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import { PIN_LENGTH } from "../../../shared/limits";
import { CenteredCard } from "../../components/layout";
import { LoginFailureNotice } from "../../components/login-failure";
import type { LoginFailure } from "../../components/login-failure";
import { storeAdmin } from "../../lib/sessions";
import { useRun } from "../../lib/use-run";

/** Screen 1. The PIN is masked: this page may be on a projector. */
export function AdminLogin() {
  const login = useMutation(api.auth.loginAdmin);
  const { isBusy, run } = useRun();
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [failure, setFailure] = useState<{
    at: number;
    result: LoginFailure;
  } | null>(null);
  const isWaiting = failure !== null && "retryAfterMs" in failure.result;
  const isReady = name.trim() !== "" && pin.length === PIN_LENGTH;

  return (
    <CenteredCard title="神秘小天使 管理後台">
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!isReady || isBusy || isWaiting) {
            return;
          }
          void run(async () => {
            const result = await login({ name, pin });
            setPin("");
            if (result.ok) {
              storeAdmin(result.token);
            } else {
              setFailure({ at: Date.now(), result });
            }
          });
        }}
      >
        <TextField
          autoComplete="off"
          fullWidth
          onChange={setName}
          value={name}
          variant="secondary"
        >
          <Label>名稱</Label>
          <Input />
        </TextField>
        <TextField
          autoComplete="off"
          fullWidth
          inputMode="numeric"
          maxLength={PIN_LENGTH}
          onChange={setPin}
          type="password"
          value={pin}
          variant="secondary"
        >
          <Label>4 碼密碼</Label>
          <Input />
        </TextField>
        {failure ? (
          <LoginFailureNotice
            failure={failure.result}
            key={failure.at}
            onWaited={() => setFailure(null)}
            wrong="名稱或密碼不正確"
          />
        ) : null}
        <Button
          fullWidth
          isDisabled={!isReady || isWaiting}
          isPending={isBusy}
          type="submit"
        >
          登入
        </Button>
      </form>
    </CenteredCard>
  );
}
