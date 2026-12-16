import { Button } from "@heroui/react";
import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import { MAX_ROUNDS } from "../../../shared/limits";
import { formatDateTime } from "../../../shared/time";
import { Confirm } from "../../components/confirm";
import { Section } from "../../components/layout";
import { Pick } from "../../components/pick";
import { RoundStatus } from "../../components/round-status";
import { useNow } from "../../lib/clock";
import { useRun } from "../../lib/use-run";
import { RoundForm } from "./round-form";
import { useAdminPage } from "./shell";
import type { EventData } from "./shell";

type Round = EventData["rounds"][number];

const NO_LIMIT = "none";

/** Screen 6. */
export function RoundsPage() {
  const { data } = useAdminPage();
  const now = useNow();
  const [edited, setEdited] = useState<"new" | Round | null>(null);
  const { event, rounds } = data;
  const isEditable = event.status === "draft" || event.status === "active";
  return (
    <>
      <GuessLimit isEditable={isEditable} />
      {rounds.map((round) => (
        <RoundSection
          isEditable={isEditable}
          key={round.id}
          now={now}
          onEdit={() => setEdited(round)}
          round={round}
        />
      ))}
      {rounds.length === 0 ? <p className="text-muted">還沒有輪次。</p> : null}
      {isEditable && rounds.length < MAX_ROUNDS ? (
        <div>
          <Button onPress={() => setEdited("new")}>新增輪次</Button>
        </div>
      ) : null}
      {edited ? (
        <RoundForm
          now={now}
          onClose={() => setEdited(null)}
          round={edited === "new" ? null : edited}
        />
      ) : null}
    </>
  );
}

function GuessLimit({ isEditable }: { isEditable: boolean }) {
  const { data, key } = useAdminPage();
  const setMax = useMutation(api.admin.rounds.setMaxGuesses);
  const { isBusy, run } = useRun();
  const max = data.event.maxGuessesPerTarget;
  return (
    <Section title="猜測規則">
      <div className="max-w-xs">
        <Pick
          choices={[
            { id: NO_LIMIT, text: "不限制" },
            ...Array.from({ length: MAX_ROUNDS }, (_, index) => ({
              id: String(index + 1),
              text:
                index === 0 ? "1 次（每輪都要猜不同人）" : `${index + 1} 次`,
            })),
          ]}
          isDisabled={!isEditable || isBusy}
          label="同一個人最多猜幾次"
          onChange={(value) =>
            run(
              () =>
                setMax({
                  ...key,
                  max: value === NO_LIMIT ? null : Number(value),
                }),
              "已儲存"
            )
          }
          value={max === null ? NO_LIMIT : String(max)}
        />
      </div>
    </Section>
  );
}

function RoundSection({
  isEditable,
  now,
  onEdit,
  round,
}: {
  isEditable: boolean;
  now: number;
  onEdit: () => void;
  round: Round;
}) {
  const { data, key } = useAdminPage();
  const remove = useMutation(api.admin.rounds.remove);
  const { isBusy, run } = useRun();
  const present = data.players.filter(({ hasLeft }) => !hasLeft);
  const done = present.filter(({ id }) => round.guessedBy.includes(id));
  const waiting = present.filter(({ id }) => !round.guessedBy.includes(id));

  return (
    <Section
      actions={
        isEditable ? (
          <>
            <Button onPress={onEdit} size="sm" variant="secondary">
              編輯
            </Button>
            <Confirm
              action="刪除"
              isDanger
              onConfirm={() =>
                run(() => remove({ ...key, roundId: round.id }), "已刪除")
              }
              title={`刪除第 ${round.number} 輪？`}
              trigger={
                <Button
                  isDisabled={round.guessedBy.length > 0 || isBusy}
                  size="sm"
                  variant="ghost"
                >
                  刪除
                </Button>
              }
            >
              後面的輪次會往前遞補編號。
            </Confirm>
          </>
        ) : null
      }
      title={
        <span className="flex items-center gap-2">
          第 {round.number} 輪 <RoundStatus now={now} round={round} />
        </span>
      }
    >
      <p>
        {formatDateTime(round.startsAt)} 到 {formatDateTime(round.endsAt)}
      </p>
      <p className="text-sm">
        猜中本人 +{round.pointsCorrect}，被認出 +{round.pointsRecognised}，搶分
        +{round.pointsDecoy}
      </p>
      {data.event.status === "draft" ? null : (
        <div className="text-sm">
          <p className="font-medium">
            已猜 {done.length} / {present.length}
          </p>
          <p>已猜：{namesOf(done)}</p>
          <p>還沒猜：{namesOf(waiting)}</p>
        </div>
      )}
    </Section>
  );
}

function namesOf(players: readonly { name: string }[]): string {
  return players.length === 0
    ? "（沒有人）"
    : players.map(({ name }) => name).join("、");
}
