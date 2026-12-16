import { useMutation } from "convex/react";
import { useState } from "react";
import { Link } from "react-router";

import { api } from "../../../convex/_generated/api";
import { MAX_PLAYERS, MIN_PLAYERS } from "../../../shared/limits";
import type { StartProblem } from "../../../shared/start";
import { Confirm } from "../../components/confirm";
import { Notice, Section } from "../../components/layout";
import { Button } from "../../components/ui/button";
import { useRun } from "../../lib/use-run";
import { useAdminPage } from "./shell";

const PROBLEMS: Record<
  StartProblem["kind"],
  { page: string; text: (count: number) => string }
> = {
  mission: { page: "pairing", text: (count) => `${count} 人還沒有任務卡` },
  mutual: { page: "pairing", text: (count) => `${count} 對互相守護` },
  players: {
    page: "players",
    text: (count) =>
      `現在 ${count} 人，需要 ${MIN_PLAYERS} 到 ${MAX_PLAYERS} 人`,
  },
  points: { page: "rounds", text: () => "有輪次的配分不正確" },
  rounds: { page: "rounds", text: () => "還沒有輪次" },
  "rounds-over": { page: "rounds", text: () => "所有輪次都已經結束" },
  ward: { page: "pairing", text: (count) => `${count} 人還沒有小主人` },
};

export function StartSection() {
  const { key } = useAdminPage();
  const start = useMutation(api.admin.events.start);
  const { isBusy, run } = useRun();
  const [missing, setMissing] = useState<readonly StartProblem[]>([]);

  return (
    <Section
      actions={
        <Confirm
          action="啟動"
          onConfirm={() =>
            run(async () => setMissing((await start(key)).missing))
          }
          title="啟動遊戲？"
          trigger={
            <Button isPending={isBusy} size="sm">
              啟動遊戲
            </Button>
          }
        >
          啟動後不能再加人，也不能重抽配對。請先確認名單齊全。
        </Confirm>
      }
      title="準備好了嗎？"
    >
      <p className="text-sm text-muted-foreground">
        順序：匯入名單 → 任務卡 → 配對和發卡 → 輪次 → 啟動
      </p>
      {missing.length > 0 ? (
        <Notice status="warning" title="還不能啟動">
          <ul className="list-disc ps-4">
            {missing.map(({ count, kind }) => (
              <li key={kind}>
                <Link
                  className="underline"
                  to={`/admin/${key.eventId}/${PROBLEMS[kind].page}`}
                >
                  {PROBLEMS[kind].text(count)}
                </Link>
              </li>
            ))}
          </ul>
        </Notice>
      ) : null}
    </Section>
  );
}
