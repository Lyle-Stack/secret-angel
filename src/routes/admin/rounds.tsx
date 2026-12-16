import { DataGrid } from "@heroui-pro/react";
import type { DataGridColumn } from "@heroui-pro/react";
import { Button } from "@heroui/react";
import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import { MAX_ROUNDS } from "../../../shared/limits";
import { formatDateTime } from "../../../shared/time";
import { Confirm } from "../../components/confirm";
import { Nothing, Section } from "../../components/layout";
import { Pick } from "../../components/pick";
import { RoundStatus } from "../../components/round-status";
import { RowMenu } from "../../components/row-menu";
import { useRun } from "../../lib/use-run";
import { RoundForm } from "./round-form";
import { useAdminPage } from "./shell";
import type { EventData } from "./shell";

type Round = EventData["rounds"][number];

const NO_LIMIT = "none";

/** Screen 6. */
export function RoundsPage() {
  const { data, key } = useAdminPage();
  const { event, players, rounds } = data;
  const remove = useMutation(api.admin.rounds.remove);
  const { run } = useRun();
  const [edited, setEdited] = useState<"new" | Round | null>(null);
  const [removed, setRemoved] = useState<Round | null>(null);
  const isEditable = event.status === "draft" || event.status === "active";
  const present = players.filter(({ hasLeft }) => !hasLeft);

  const columns: DataGridColumn<Round>[] = [
    {
      cell: (round) => (
        <span className="flex items-center gap-2 font-medium whitespace-nowrap">
          第 {round.number} 輪 <RoundStatus round={round} />
        </span>
      ),
      header: "輪次",
      id: "number",
      isRowHeader: true,
    },
    {
      cell: ({ endsAt, startsAt }) => (
        <span className="whitespace-nowrap tabular-nums">
          {formatDateTime(startsAt)}
          <br />到 {formatDateTime(endsAt)}
        </span>
      ),
      header: "時間",
      id: "time",
    },
    {
      cell: ({ pointsCorrect, pointsDecoy, pointsRecognised }) => (
        <span className="whitespace-nowrap">
          猜中本人 +{pointsCorrect}
          <br />
          被認出 +{pointsRecognised}，搶分 +{pointsDecoy}
        </span>
      ),
      header: "配分",
      id: "points",
    },
    ...(event.status === "draft"
      ? []
      : ([
          {
            cell: ({ guessedBy }) => {
              const done = present.filter(({ id }) => guessedBy.includes(id));
              const waiting = present.filter(
                ({ id }) => !guessedBy.includes(id)
              );
              return (
                <div className="min-w-60 text-sm">
                  <p className="font-medium">
                    已猜 {done.length} / {present.length}
                  </p>
                  <p>已猜：{namesOf(done)}</p>
                  <p>還沒猜：{namesOf(waiting)}</p>
                </div>
              );
            },
            header: "完成度",
            id: "done",
          },
        ] satisfies DataGridColumn<Round>[])),
    ...(isEditable
      ? ([
          {
            align: "end",
            cell: (round) => (
              <RowMenu
                items={[
                  { id: "edit", text: "編輯" },
                  // With a guess in it the server refuses.
                  ...(round.guessedBy.length > 0
                    ? []
                    : [
                        { id: "remove" as const, isDanger: true, text: "刪除" },
                      ]),
                ]}
                label={`第 ${round.number} 輪的操作`}
                onAction={(what) =>
                  what === "edit" ? setEdited(round) : setRemoved(round)
                }
              />
            ),
            header: "操作",
            id: "actions",
          },
        ] satisfies DataGridColumn<Round>[])
      : []),
  ];

  return (
    <>
      <Section
        actions={
          isEditable && rounds.length < MAX_ROUNDS ? (
            <Button onPress={() => setEdited("new")} size="sm">
              新增輪次
            </Button>
          ) : null
        }
        title={`輪次 ${rounds.length} / ${MAX_ROUNDS}`}
      >
        <DataGrid
          aria-label="輪次"
          columns={columns}
          contentClassName="min-w-180"
          data={rounds}
          getRowId={({ id }) => id}
          renderEmptyState={() => <Nothing title="還沒有輪次" />}
          verticalAlign="top"
        />
      </Section>
      <GuessLimit isEditable={isEditable} />
      {edited ? (
        <RoundForm
          onClose={() => setEdited(null)}
          round={edited === "new" ? null : edited}
        />
      ) : null}
      {removed ? (
        <Confirm
          action="刪除"
          isDanger
          onClose={() => setRemoved(null)}
          onConfirm={() =>
            run(() => remove({ ...key, roundId: removed.id }), "已刪除")
          }
          title={`刪除第 ${removed.number} 輪？`}
        >
          後面的輪次會往前遞補編號。
        </Confirm>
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

function namesOf(players: readonly { name: string }[]): string {
  return players.length === 0
    ? "（沒有人）"
    : players.map(({ name }) => name).join("、");
}
