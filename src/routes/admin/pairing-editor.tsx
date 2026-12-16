import { DataGrid } from "@heroui-pro/react";
import type { DataGridColumn } from "@heroui-pro/react";
import { Button, Chip } from "@heroui/react";
import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import {
  chainsOf,
  movedInChain,
  pairingProblems,
  withWard,
} from "../../../shared/pairing";
import { Confirm } from "../../components/confirm";
import { Notice } from "../../components/layout";
import { PersonAvatar } from "../../components/person";
import { Pick } from "../../components/pick";
import { useRun } from "../../lib/use-run";
import { useAdminPage } from "./shell";
import type { Answers, EventData } from "./shell";

type PlayerId = Id<"players">;
type MissionId = Id<"missions">;
/** `chain`: which ring they are in, counted from 1. */
type Row = EventData["players"][number] & { chain: number };

/** A choice cannot have an empty id. */
const NONE = "none";

/** Changes stay here until 「儲存」 sends the whole pairing. */
export function PairingEditor({
  answers,
  isEditable,
}: {
  answers: Answers;
  isEditable: boolean;
}) {
  const { data, key } = useAdminPage();
  const { event, hasGuesses, missions, pairing: saved, players } = data;
  const save = useMutation(api.admin.pairing.save);
  const { isBusy, run } = useRun();
  const [wards, setWards] = useState(() => wardsOf(answers));
  const [cards, setCards] = useState(() => cardsOf(answers));

  const ids = players.map(({ id }) => id);
  // In the order of who guards whom, which is what dragging changes. A ring
  // starts at whoever was highest, so a moved row stays where it was dropped.
  const [order, setOrder] = useState(ids);
  const rows = chainsOf([...order, ...ids], wards).flatMap((chain, index) =>
    chain.flatMap((id) => {
      const player = players.find((each) => each.id === id);
      return player ? [{ ...player, chain: index + 1 }] : [];
    })
  );
  const { mutual, withoutAngel, withoutWard } = pairingProblems(ids, wards);
  const isLegal = mutual.length === 0 && withoutWard.length === 0;
  const isComplete = isLegal && ids.every((id) => cards.has(id));
  const isChanged = answers.some(
    ({ angelId, missionId, wardId }) =>
      (wards.get(angelId) ?? null) !== wardId ||
      (cards.get(angelId) ?? null) !== missionId
  );

  function reset() {
    setOrder(ids);
    setWards(wardsOf(answers));
    setCards(cardsOf(answers));
  }

  function send() {
    void run(
      () =>
        save({
          ...key,
          expectedVersion: saved.version,
          rows: ids.map((angelId) => ({
            angelId,
            missionId: cards.get(angelId) ?? null,
            wardId: wards.get(angelId) ?? null,
          })),
        }),
      "配對已儲存"
    );
  }

  const columns: DataGridColumn<Row>[] = [
    {
      cell: ({ avatarUrl, hasLeft, name }) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <PersonAvatar name={name} size="sm" url={avatarUrl} />
          {name}
          {hasLeft ? "（已離開）" : ""}
        </div>
      ),
      header: "小天使",
      id: "angel",
      isRowHeader: true,
    },
    {
      cell: ({ id, name }) => (
        <Pick
          choices={[
            { id: NONE, text: "（還沒有小主人）" },
            ...players
              .filter((other) => other.id !== id)
              .map((other) => ({ id: other.id, text: other.name })),
          ]}
          isBare
          isDisabled={!isEditable}
          label={`${name} 的小主人`}
          onChange={(value) =>
            setWards(
              withWard(wards, id, value === NONE ? null : (value as PlayerId))
            )
          }
          value={wards.get(id) ?? NONE}
        />
      ),
      header: "守護的小主人",
      id: "ward",
      minWidth: 170,
    },
    {
      cell: ({ id, name }) => (
        <Pick
          choices={[
            { id: NONE, text: "（還沒有任務卡）" },
            ...missions.map((each) => ({ id: each.id, text: each.title })),
          ]}
          isBare
          isDisabled={!isEditable}
          label={`${name} 的任務卡`}
          onChange={(value) => {
            const next = new Map(cards);
            if (value === NONE) {
              next.delete(id);
            } else {
              next.set(id, value as MissionId);
            }
            setCards(next);
          }}
          value={cards.get(id) ?? NONE}
        />
      ),
      header: "任務卡",
      id: "mission",
      minWidth: 170,
    },
    {
      cell: ({ chain, id }) => (
        <div className="flex flex-wrap gap-1">
          {isLegal ? (
            <Chip size="sm" variant="soft">
              第 {chain} 圈
            </Chip>
          ) : null}
          {wards.has(id) ? null : <Problem text="沒有小主人" />}
          {withoutAngel.includes(id) ? <Problem text="沒人守護" /> : null}
          {mutual.some((pair) => pair.includes(id)) ? (
            <Problem text="互相守護" />
          ) : null}
          {cards.has(id) ? null : <Problem text="沒有任務卡" />}
        </div>
      ),
      header: "狀況",
      id: "problems",
    },
  ];

  return (
    <>
      <p className="text-sm text-muted">
        每個人守護排在下面的那一位，一圈的最後一位守護第一位。
        {isEditable ? "拖拉左邊的把手可以換位置，也可以直接選小主人。" : ""}
      </p>
      <DataGrid
        aria-label="誰守護誰"
        columns={columns}
        contentClassName="min-w-190"
        data={rows}
        getRowId={({ id }) => id}
        onReorder={
          isEditable
            ? ({ keys, reorderedData, target }) => {
                const [moved] = [...keys] as PlayerId[];
                if (moved) {
                  setOrder(reorderedData.map(({ id }) => id));
                  setWards(
                    movedInChain(
                      wards,
                      moved,
                      target.key as PlayerId,
                      target.dropPosition
                    )
                  );
                }
              }
            : undefined
        }
      />
      {isEditable && isChanged ? (
        <>
          {event.status === "active" && !isComplete ? (
            <Notice
              status="warning"
              title="活動進行中，每個人都要有小主人和任務卡才能儲存"
            />
          ) : null}
          <div className="flex gap-2">
            {hasGuesses ? (
              <Confirm
                action="仍要儲存"
                onConfirm={send}
                title="已經有人猜過了"
                trigger={
                  <Button isDisabled={!isComplete} isPending={isBusy}>
                    儲存
                  </Button>
                }
              >
                對錯一律以開始揭曉時的配對計算，先前猜對的人可能變成猜錯。
              </Confirm>
            ) : (
              <Button
                isDisabled={event.status === "active" && !isComplete}
                isPending={isBusy}
                onPress={send}
              >
                儲存
              </Button>
            )}
            <Button onPress={reset} variant="tertiary">
              放棄變更
            </Button>
          </div>
        </>
      ) : null}
    </>
  );
}

function Problem({ text }: { text: string }) {
  return (
    <Chip color="danger" size="sm" variant="soft">
      {text}
    </Chip>
  );
}

function wardsOf(answers: Answers): Map<PlayerId, PlayerId> {
  return new Map(
    answers.flatMap(({ angelId, wardId }) =>
      wardId ? [[angelId, wardId] as const] : []
    )
  );
}

function cardsOf(answers: Answers): Map<PlayerId, MissionId> {
  return new Map(
    answers.flatMap(({ angelId, missionId }) =>
      missionId ? [[angelId, missionId] as const] : []
    )
  );
}
