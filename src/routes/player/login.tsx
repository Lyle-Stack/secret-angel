import {
  Button,
  Input,
  InputOTP,
  Label,
  REGEXP_ONLY_DIGITS,
  TextField,
} from "@heroui/react";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";

import { api } from "../../../convex/_generated/api";
import { isCode } from "../../../shared/ids";
import { PIN_LENGTH } from "../../../shared/limits";
import { CenteredCard, Loading } from "../../components/layout";
import { LoginFailureNotice } from "../../components/login-failure";
import type { LoginFailure } from "../../components/login-failure";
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
        title="這個連結無效"
      />
    );
  }
  if (event === undefined) {
    return <Loading />;
  }
  return event.isClosed ? (
    <CenteredCard description="這場活動已經關閉" title={event.name} />
  ) : (
    <CenteredCard description={event.description} title={event.name}>
      <LoginForm code={code} kind={kind} />
    </CenteredCard>
  );
}

function LoginForm({ code, kind }: { code: string; kind: "event" | "player" }) {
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

  function submit() {
    void run(async () => {
      const result =
        kind === "player"
          ? await loginByLink({ linkCode: code, pin })
          : await loginByName({ eventCode: code, name, pin });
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
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (isReady && !isBusy && !isWaiting) {
          submit();
        }
      }}
    >
      {kind === "event" ? (
        <TextField
          autoComplete="off"
          fullWidth
          onChange={setName}
          value={name}
          variant="secondary"
        >
          <Label>姓名</Label>
          <Input placeholder="你的姓名或顯示名稱" />
        </TextField>
      ) : null}
      <div className="flex flex-col gap-1">
        <Label htmlFor="pin">4 碼密碼</Label>
        <InputOTP
          autoComplete="off"
          id="pin"
          maxLength={PIN_LENGTH}
          onChange={setPin}
          pattern={REGEXP_ONLY_DIGITS}
          value={pin}
          variant="secondary"
        >
          <InputOTP.Group>
            <InputOTP.Slot index={0} />
            <InputOTP.Slot index={1} />
            <InputOTP.Slot index={2} />
            <InputOTP.Slot index={3} />
          </InputOTP.Group>
        </InputOTP>
      </div>
      {failure ? (
        <LoginFailureNotice
          failure={failure.result}
          key={failure.at}
          onWaited={() => setFailure(null)}
          wrong={kind === "player" ? "密碼不正確" : "姓名或密碼不正確"}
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
  );
}
