import { useMutation } from "convex/react";

import { api } from "../../../convex/_generated/api";
import { Confirm } from "../../components/confirm";
import { Loading, Nothing, Notice, Section } from "../../components/layout";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { useRun } from "../../lib/use-run";
import { PairingEditor } from "./pairing-editor";
import { useAdminPage, useAnswers } from "./shell";

/** Screen 4. Numbers only, until the answers are asked for. */
export function PairingPage() {
  const { data } = useAdminPage();
  const { answers, isLoading, toggle } = useAnswers();
  const { event, pairing } = data;
  const isEditable = event.status === "draft" || event.status === "active";
  return (
    <>
      <Summary />
      <Section actions={toggle} title="誰守護誰">
        {isLoading ? <Loading /> : null}
        {answers ? (
          <PairingEditor
            answers={answers}
            isEditable={isEditable}
            // Someone else saved: what was drawn up here is out of date.
            key={pairing.version}
          />
        ) : null}
        {!answers && !isLoading ? (
          <Nothing title="答案先遮住了">
            你也要玩的話，不用打開這裡。上面的數字就能確認配對完整。
          </Nothing>
        ) : null}
      </Section>
    </>
  );
}

function Summary() {
  const { data, key } = useAdminPage();
  const { event, missions, pairing, players } = data;
  const randomize = useMutation(api.admin.pairing.randomize);
  const deal = useMutation(api.admin.pairing.deal);
  const { isBusy, run } = useRun();
  const call = { ...key, expectedVersion: pairing.version };
  const { mutual, rings, withoutMission, withoutWard } = pairing;

  return (
    <Section
      actions={
        event.status === "draft" ? (
          <>
            <Button
              disabled={withoutWard === 0 || isBusy}
              onClick={() =>
                run(() => randomize({ ...call, mode: "fill" }), "配對完成")
              }
              size="sm"
            >
              隨機配對
            </Button>
            <Button
              disabled={withoutMission === 0 || missions.length === 0 || isBusy}
              onClick={() => run(() => deal(call), "發卡完成")}
              size="sm"
            >
              隨機發卡
            </Button>
            <Confirm
              action="全部重抽"
              isDanger
              onConfirm={() =>
                run(() => randomize({ ...call, mode: "all" }), "已全部重抽")
              }
              title="全部重抽配對？"
              trigger={
                <Button
                  disabled={players.length === 0 || isBusy}
                  size="sm"
                  variant="ghost"
                >
                  全部重抽
                </Button>
              }
            >
              現在的配對會全部換掉。任務卡不變。
            </Confirm>
          </>
        ) : null
      }
      title="配對狀況"
    >
      <div className="flex flex-wrap gap-2">
        <Figure label="人數" value={players.length} />
        <Figure isProblem label="還沒配對" value={withoutWard} />
        <Figure isProblem label="還沒發卡" value={withoutMission} />
        <Figure isProblem label="互相守護" value={mutual} />
      </div>
      {players.length > 0 && rings.length > 0 ? (
        <Notice status="success" title="配對完整">
          共 {rings.length} 圈，每圈 {rings.join("、")} 人
        </Notice>
      ) : null}
      {missions.length > 0 && missions.length < players.length ? (
        <Notice
          status="warning"
          title={`任務卡比人數少 ${players.length - missions.length} 張，會有人拿到一樣的卡`}
        />
      ) : null}
    </Section>
  );
}

/** A count. What should be zero, and is not, stands out. */
function Figure({
  isProblem = false,
  label,
  value,
}: {
  isProblem?: boolean;
  label: string;
  value: number;
}) {
  return (
    <Badge
      className="text-base"
      variant={isProblem && value > 0 ? "destructive" : "default"}
    >
      {label} {value}
    </Badge>
  );
}
