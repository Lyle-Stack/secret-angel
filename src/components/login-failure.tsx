import { useEffect, useEffectEvent, useState } from "react";

import { secondsOf } from "../lib/errors";
import { Notice } from "./layout";

export type LoginFailure =
  | { ok: false; reason: "bad-link" }
  | { ok: false; reason: "closed" }
  | { ok: false; reason: "busy" | "locked"; retryAfterMs: number }
  | { ok: false; reason: "wrong"; remaining: number };

/** Remount it (`key`) for each failure, since it counts from when it appears. */
export function LoginFailureNotice({
  failure,
  onWaited,
  wrong,
}: {
  failure: LoginFailure;
  /** The wait is over: try again. */
  onWaited: () => void;
  /** 「密碼不正確」 or 「姓名或密碼不正確」 */
  wrong: string;
}) {
  if (failure.reason === "bad-link") {
    return <Notice status="destructive" title="這個連結無效" />;
  }
  if (failure.reason === "closed") {
    return <Notice status="warning" title="活動已經關閉" />;
  }
  if (failure.reason === "wrong") {
    return (
      <Notice status="destructive" title={wrong}>
        還可以再試 {failure.remaining} 次
      </Notice>
    );
  }
  return (
    <Notice
      status="warning"
      title={
        failure.reason === "locked"
          ? "輸入錯誤太多次，暫時鎖定"
          : "現在登入的人太多"
      }
    >
      <Countdown ms={failure.retryAfterMs} onEnd={onWaited} />
    </Notice>
  );
}

function Countdown({ ms, onEnd }: { ms: number; onEnd: () => void }) {
  const [left, setLeft] = useState(ms);
  const end = useEffectEvent(onEnd);

  useEffect(() => {
    const endsAt = Date.now() + ms;
    const timer = setInterval(() => {
      const next = endsAt - Date.now();
      setLeft(next);
      if (next <= 0) {
        clearInterval(timer);
        end();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [ms]);

  return <>請等 {secondsOf(left)} 秒再試</>;
}
