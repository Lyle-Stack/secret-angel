import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import type { ReactNode } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";

import { api } from "../../../convex/_generated/api";
import { isCode } from "../../../shared/ids";
import { PIN_LENGTH } from "../../../shared/limits";
import { CenteredCard, Loading } from "../../components/layout";
import { LoginFailureNotice } from "../../components/login-failure";
import type { LoginFailure } from "../../components/login-failure";
import { PinInput } from "../../components/pin-input";
import { Button, buttonVariants } from "../../components/ui/button";
import { Field, FieldLabel, Form } from "../../components/ui/field";
import { Input } from "../../components/ui/input";
import { storePlayer, useEventOfLink } from "../../lib/sessions";
import { useRun } from "../../lib/use-run";

/** `/j/<code>`: their own link. It never says whose it is. */
export function LinkLogin() {
  const { code = "" } = useParams();
  const eventCode = useEventOfLink(code);
  return eventCode === null ? (
    <PlayerLogin code={code} key={code} kind="player" />
  ) : (
    <Navigate replace to={`/e/${eventCode}`} />
  );
}

/** By personal link only the PIN is asked, by the event's link the name too. */
export function PlayerLogin({
  code,
  kind,
}: {
  code: string;
  kind: "event" | "player";
}) {
  const event = useQuery(
    api.auth.lookup,
    isCode(code) ? { code, kind } : "skip"
  );
  if (!isCode(code) || event === null) {
    return (
      <CenteredCard
        description="請再確認一次，或向主辦人要新的連結"
        footer={<ToFront>回首頁</ToFront>}
        title="這個連結無效"
      />
    );
  }
  if (event === undefined) {
    return <Loading />;
  }
  return event.isClosed ? (
    <CenteredCard
      description="這場活動已經關閉"
      footer={<ToFront>回首頁</ToFront>}
      title={event.name}
    />
  ) : (
    <CenteredCard
      description={event.description}
      footer={
        kind === "player" ? (
          <ToFront isNaming>改用名字登入</ToFront>
        ) : (
          <ToFront>回首頁</ToFront>
        )
      }
      title={event.name}
    >
      <LoginForm code={code} kind={kind} />
    </CenteredCard>
  );
}

/** What the front page is told by who came to it to give their name. */
export interface FrontState {
  isNaming: boolean;
}

export function ToFront({
  children,
  isNaming = false,
}: {
  children: ReactNode;
  isNaming?: boolean;
}) {
  return (
    <Link
      className={buttonVariants({
        className: "bg-background",
        size: "sm",
        variant: "ghost",
      })}
      state={{ isNaming } satisfies FrontState}
      to="/"
    >
      {children}
    </Link>
  );
}

/** At the front there is no code: the name and the PIN tell the event. */
export function LoginForm(
  props: { code: string; kind: "event" | "player" } | { kind: "front" }
) {
  const { kind } = props;
  const loginAtFront = useMutation(api.auth.loginAtFront);
  const loginByName = useMutation(api.auth.loginByName);
  const loginByLink = useMutation(api.auth.loginByLink);
  const navigate = useNavigate();
  const { isBusy, run } = useRun();
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [failure, setFailure] = useState<{
    at: number;
    result: LoginFailure;
  } | null>(null);

  const isWaiting = failure !== null && "retryAfterMs" in failure.result;
  const isReady =
    pin.length === PIN_LENGTH && (kind === "player" || name.trim() !== "");

  function login() {
    if (props.kind === "front") {
      return loginAtFront({ name, pin });
    }
    return props.kind === "player"
      ? loginByLink({ linkCode: props.code, pin })
      : loginByName({ eventCode: props.code, name, pin });
  }

  function submit() {
    void run(async () => {
      const result = await login();
      setPin("");
      if (result.ok) {
        const { eventCode, linkCode, token } = result;
        storePlayer(eventCode, { linkCode, token });
        void navigate(`/e/${eventCode}`, { replace: true });
      } else {
        setFailure({ at: Date.now(), result });
      }
    });
  }

  return (
    <Form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (isReady && !isBusy && !isWaiting) {
          submit();
        }
      }}
    >
      {kind === "player" ? null : (
        <Field>
          <FieldLabel>姓名</FieldLabel>
          <Input
            autoComplete="off"
            onValueChange={setName}
            placeholder="你的姓名或顯示名稱"
            value={name}
          />
        </Field>
      )}
      <PinInput
        isInvalid={failure?.result.reason === "wrong"}
        onChange={setPin}
        value={pin}
      />
      {failure ? (
        <LoginFailureNotice
          failure={failure.result}
          key={failure.at}
          onWaited={() => setFailure(null)}
          wrong={kind === "player" ? "密碼不正確" : "姓名或密碼不正確"}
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
  );
}
