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
import { ListTable } from "../../components/list-table";
import type { Column } from "../../components/list-table";
import { PersonAvatar, ShortName } from "../../components/person";
import { Pick } from "../../components/pick";
import type { Drop } from "../../components/sortable-rows";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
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

  function move({ id, position, targetId }: Drop) {
    const others = rows.map((row) => row.id).filter((each) => each !== id);
    const at = others.indexOf(targetId as PlayerId);
    others.splice(position === "before" ? at : at + 1, 0, id as PlayerId);
    setOrder(others);
    setWards(
      movedInChain(wards, id as PlayerId, targetId as PlayerId, position)
    );
  }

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

  const columns: Column<Row>[] = [
    {
      cell: ({ avatarUrl, hasLeft, id, name }) => (
        <div className="flex items-center gap-2">
          <PersonAvatar id={id} size="sm" url={avatarUrl} />
          <div>
            <ShortName name={name} />
            {hasLeft ? (
              <span className="text-xs text-muted-foreground">（已離開）</span>
            ) : null}
          </div>
        </div>
      ),
      header: "小天使",
      id: "angel",
      isRowHeader: true,
    },
    {
      cell: ({ id, name }) => (
        <div className="w-40">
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
        </div>
      ),
      header: "守護的小主人",
      id: "ward",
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
      grows: true,
      header: "任務卡",
      id: "mission",
    },
    {
      cell: ({ chain, id }) => (
        <div className="flex flex-col">
          {isLegal ? <Badge>第 {chain} 圈</Badge> : null}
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
      <p className="text-sm text-muted-foreground">
        每個人守護排在下面的那一位，一圈的最後一位守護第一位。
        {isEditable ? "拖拉左邊的把手可以換位置，也可以直接選小主人。" : ""}
      </p>
      <ListTable
        label="誰守護誰"
        columns={columns}
        rows={rows}
        nameOf={({ name }) => name}
        onMove={isEditable ? move : undefined}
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
                  <Button disabled={!isComplete} isPending={isBusy}>
                    儲存
                  </Button>
                }
              >
                對錯一律以開始揭曉時的配對計算，先前猜對的人可能變成猜錯。
              </Confirm>
            ) : (
              <Button
                disabled={event.status === "active" && !isComplete}
                isPending={isBusy}
                onClick={send}
              >
                儲存
              </Button>
            )}
            <Button onClick={reset} variant="ghost">
              放棄變更
            </Button>
          </div>
        </>
      ) : null}
    </>
  );
}

function Problem({ text }: { text: string }) {
  return <Badge variant="destructive">{text}</Badge>;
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
