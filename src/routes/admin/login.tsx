import { useMutation } from "convex/react";
import { useState } from "react";
import { Link, useMatch, useNavigate } from "react-router";

import { api } from "../../../convex/_generated/api";
import { PIN_LENGTH } from "../../../shared/limits";
import { CenteredCard } from "../../components/layout";
import { LoginFailureNotice } from "../../components/login-failure";
import type { LoginFailure } from "../../components/login-failure";
import { Button, buttonVariants } from "../../components/ui/button";
import { Field, FieldLabel, Form } from "../../components/ui/field";
import { Input } from "../../components/ui/input";
import { storeAdmin, storePlayer } from "../../lib/sessions";
import { useRun } from "../../lib/use-run";

/**
 * Screen 1, for backend accounts and for organizers. The PIN is masked: this
 * page may be on a projector.
 */
export function AdminLogin() {
  const login = useMutation(api.auth.loginAdmin);
  const isOverview = useMatch("/admin") !== null;
  const navigate = useNavigate();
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
    <CenteredCard
      footer={
        <Link
          className={buttonVariants({
            className: "bg-background",
            size: "sm",
            variant: "ghost",
          })}
          to="/"
        >
          回首頁
        </Link>
      }
      description="給管理員用。組員請回首頁登入。"
      title="神秘小天使 管理後台"
    >
      <Form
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
              const { player, token } = result;
              if (player) {
                const { eventCode, eventId, linkCode } = player;
                storePlayer(eventCode, { linkCode, token });
                // Their only event. Any other page is the one they asked for.
                if (isOverview) {
                  void navigate(`/admin/${eventId}/players`, { replace: true });
                }
              }
              storeAdmin(token);
            } else {
              setFailure({ at: Date.now(), result });
            }
          });
        }}
      >
        <Field>
          <FieldLabel>名稱</FieldLabel>
          <Input autoComplete="off" onValueChange={setName} value={name} />
        </Field>
        <Field>
          <FieldLabel>4 碼密碼</FieldLabel>
          <Input
            autoComplete="off"
            inputMode="numeric"
            maxLength={PIN_LENGTH}
            onValueChange={setPin}
            type="password"
            value={pin}
          />
        </Field>
        {failure ? (
          <LoginFailureNotice
            failure={failure.result}
            key={failure.at}
            onWaited={() => setFailure(null)}
            wrong="名稱或密碼不正確"
          />
        ) : null}
        <Button
          className="w-full"
          disabled={!isReady || isWaiting}
          isPending={isBusy}
          type="submit"
        >
          登入
        </Button>
      </Form>
    </CenteredCard>
  );
}
