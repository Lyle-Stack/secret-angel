import { Button, Chip } from "@heroui/react";
import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { pairingProblems, ringsOf, withWard } from "../../../shared/pairing";
import { Confirm } from "../../components/confirm";
import { Notice } from "../../components/layout";
import { PersonAvatar } from "../../components/person";
import { Pick } from "../../components/pick";
import { useRun } from "../../lib/use-run";
import { useAdminPage } from "./shell";
import type { Answers } from "./shell";

type PlayerId = Id<"players">;
type MissionId = Id<"missions">;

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
  const nameOf = (id: string) =>
    players.find((player) => player.id === id)?.name ?? "";
  const { mutual, withoutAngel, withoutWard } = pairingProblems(ids, wards);
  const isLegal = mutual.length === 0 && withoutWard.length === 0;
  const isComplete = isLegal && ids.every((id) => cards.has(id));
  const isChanged = answers.some(
    ({ angelId, missionId, wardId }) =>
      (wards.get(angelId) ?? null) !== wardId ||
      (cards.get(angelId) ?? null) !== missionId
  );

  function reset() {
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

  return (
    <>
      <ul className="flex flex-col divide-y divide-separator">
        {players.map(({ avatarUrl, hasLeft, id, name }) => (
          <li
            className="grid items-center gap-2 py-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
            key={id}
          >
            <div className="flex items-center gap-2">
              <PersonAvatar name={name} size="sm" url={avatarUrl} />
              <span>
                {name}
                {hasLeft ? "（已離開）" : ""} 守護
              </span>
            </div>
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
                  withWard(
                    wards,
                    id,
                    value === NONE ? null : (value as PlayerId)
                  )
                )
              }
              value={wards.get(id) ?? NONE}
            />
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
            <div className="flex flex-wrap gap-1">
              {wards.has(id) ? null : <Problem text="沒有小主人" />}
              {withoutAngel.includes(id) ? <Problem text="沒人守護" /> : null}
              {mutual.some((pair) => pair.includes(id)) ? (
                <Problem text="互相守護" />
              ) : null}
              {cards.has(id) ? null : <Problem text="沒有任務卡" />}
            </div>
          </li>
        ))}
      </ul>
      {isLegal ? (
        <div className="flex flex-col gap-1 text-sm">
          {ringsOf(ids, wards).map((ring) => (
            <p key={ring[0]}>
              {[...ring, ...ring.slice(0, 1)].map(nameOf).join(" → ")}
            </p>
          ))}
        </div>
      ) : null}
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
