import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import { Confirm } from "../../components/confirm";
import { Loading, Nothing, Notice, Section } from "../../components/layout";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { useRun } from "../../lib/use-run";
import { PairingEditor } from "./pairing-editor";
import type { PairingDraft } from "./pairing-editor";
import { useAdminPage, useAnswers } from "./shell";

/** Screen 4. Numbers only, until the answers are asked for. */
export function PairingPage() {
  const { data } = useAdminPage();
  const { answers, isLoading, toggle } = useAnswers();
  const { event, pairing } = data;
  const [draft, setDraft] = useState<PairingDraft | null>(null);
  const isEditable = event.status === "draft" || event.status === "active";
  return (
    <>
      <Summary isUnsaved={draft !== null} onReplaced={() => setDraft(null)} />
      <Section actions={toggle} title="誰守護誰">
        {isLoading ? <Loading /> : null}
        {answers ? (
          <PairingEditor
            answers={answers}
            draft={draft}
            isEditable={isEditable}
            // Another pairing: its rows start in their own order.
            key={pairing.version}
            onDraft={setDraft}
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

function Summary({
  isUnsaved,
  onReplaced,
}: {
  /** There are changes below that a draw would throw away. */
  isUnsaved: boolean;
  onReplaced: () => void;
}) {
  const { data, key } = useAdminPage();
  const { event, missions, pairing, players } = data;
  const randomize = useMutation(api.admin.pairing.randomize);
  const deal = useMutation(api.admin.pairing.deal);
  const { isBusy, run } = useRun();
  const call = { ...key, expectedVersion: pairing.version };
  const { mutual, rings, withoutMission, withoutWard } = pairing;
  const [asked, setAsked] = useState<"cards" | "wards" | null>(null);

  async function replace(action: () => Promise<unknown>, done: string) {
    if (await run(action, done)) {
      onReplaced();
    }
  }

  function draw(what: "cards" | "wards") {
    void (what === "wards"
      ? replace(() => randomize({ ...call, mode: "fill" }), "配對完成")
      : replace(() => deal(call), "發卡完成"));
  }

  return (
    <Section
      actions={
        event.status === "draft" ? (
          <>
            <Button
              disabled={withoutWard === 0 || isBusy}
              onClick={() => (isUnsaved ? setAsked("wards") : draw("wards"))}
              size="sm"
            >
              隨機配對
            </Button>
            <Button
              disabled={withoutMission === 0 || missions.length === 0 || isBusy}
              onClick={() => (isUnsaved ? setAsked("cards") : draw("cards"))}
              size="sm"
            >
              隨機發卡
            </Button>
            <Confirm
              action="全部重抽"
              isDanger
              onConfirm={() =>
                replace(() => randomize({ ...call, mode: "all" }), "已全部重抽")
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
              {isUnsaved ? "還沒儲存的修改也會不見。" : null}
            </Confirm>
            {asked ? (
              <Confirm
                action="不儲存，繼續"
                isDanger
                onClose={() => setAsked(null)}
                onConfirm={() => draw(asked)}
                title="有還沒儲存的修改"
              >
                繼續的話，下面的修改會不見。想留下來，先按「取消」，儲存後再抽。
              </Confirm>
            ) : null}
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
