import {
  Button,
  Description,
  Form,
  Label,
  Radio,
  RadioGroup,
} from "@heroui/react";
import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { targetBlock } from "../../../shared/guessing";
import { TEXT_MAX } from "../../../shared/limits";
import { roundPhase } from "../../../shared/rounds";
import { parseReason } from "../../../shared/text";
import { formatDateTime } from "../../../shared/time";
import { Notice, Section } from "../../components/layout";
import { LEFT_NAME, PersonAvatar } from "../../components/person";
import { FieldMessage, TextInput } from "../../components/text-input";
import { formatDuration, useNow } from "../../lib/clock";
import { useRun } from "../../lib/use-run";
import { usePlayerPage } from "./shell";
import type { PlayerPage } from "./shell";

type Round = PlayerPage["game"]["rounds"][number];

const BLOCKS = {
  left: "已離開",
  limit: "已達猜測上限",
  self: "這是你",
} as const;

/** Screen 10. */
export function GuessPage() {
  const { home } = usePlayerPage();
  return (
    <>
      {home.event.status === "active" ? <OpenRound /> : null}
      <History />
    </>
  );
}

/**
 * The round that is open. Once shown it stays, though its time runs out, so
 * that a text not yet sent is not lost; going on is the person's own choice.
 */
function OpenRound() {
  const { game, home } = usePlayerPage();
  const now = useNow();
  const open = game.rounds.find((round) => roundPhase(round, now) === "open");
  const [keptId, setKeptId] = useState(open?.id);
  if (keptId === undefined && open) {
    setKeptId(open.id);
  }
  const shown = game.rounds.find((round) => round.id === keptId) ?? open;

  if (home.me.hasLeft) {
    return <Notice status="warning" title="你已離開這場活動，不能再猜測" />;
  }
  if (!shown) {
    const next = game.rounds.find(
      (round) => roundPhase(round, now) === "upcoming"
    );
    return next ? (
      <Notice status="accent" title={`第 ${next.number} 輪還沒開始`}>
        {formatDateTime(next.startsAt)} 開始
      </Notice>
    ) : (
      <Notice status="accent" title="所有輪次已結束，等待揭曉" />
    );
  }
  return (
    <>
      {roundPhase(shown, now) === "open" ? null : (
        <Notice status="warning" title={`第 ${shown.number} 輪已經截止`}>
          <p>還沒送出的內容不會計入。</p>
          {open ? (
            <Button
              className="mt-2"
              onPress={() => setKeptId(open.id)}
              size="sm"
            >
              前往第 {open.number} 輪
            </Button>
          ) : null}
        </Notice>
      )}
      <GuessForm key={shown.id} now={now} round={shown} />
    </>
  );
}

function GuessForm({ now, round }: { now: number; round: Round }) {
  const { game, token } = usePlayerPage();
  const saveGuess = useMutation(api.player.saveGuess);
  const { isBusy, run } = useRun();
  const saved = game.guesses.find((guess) => guess.roundId === round.id);
  const savedTarget = saved?.target.kind === "player" ? saved.target.id : null;
  const [targetId, setTargetId] = useState<Id<"players"> | null>(savedTarget);
  const [reason, setReason] = useState(saved?.reason ?? "");

  const isOpen = roundPhase(round, now) === "open";
  const people = game.people.map((person) => ({
    ...person,
    block: targetBlock(person, {
      guesserId: "",
      maxPerTarget: game.maxGuessesPerTarget ?? undefined,
      others: game.guesses.flatMap(({ roundId, target }) =>
        roundId !== round.id && target.kind === "player" ? [target.id] : []
      ),
      present: savedTarget ?? undefined,
    }),
  }));

  return (
    <Section title={`第 ${round.number} 輪：誰是我的小天使？`}>
      <p className="text-sm text-muted">
        {formatDateTime(round.endsAt)} 截止
        {isOpen ? `，還有 ${formatDuration(round.endsAt - now)}` : ""}
      </p>
      {people.every(({ block }) => block !== null) ? (
        <Notice status="warning" title="沒有可以選的人了，請通知主辦人" />
      ) : null}
      <Form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (targetId !== null) {
            void run(
              () => saveGuess({ reason, roundId: round.id, targetId, token }),
              saved ? "已更新猜測" : "已送出猜測"
            );
          }
        }}
      >
        <RadioGroup
          isDisabled={!isOpen}
          isRequired
          name="target"
          onChange={(value) => setTargetId(value as Id<"players">)}
          value={targetId}
        >
          <Label>我猜是</Label>
          <div className="grid grid-cols-2 gap-2">
            {people.map(({ avatarUrl, block, displayName, id }) => (
              <Radio
                aria-label={
                  block === null
                    ? displayName
                    : `${displayName}，${BLOCKS[block]}`
                }
                className="m-0 min-w-0"
                isDisabled={block !== null}
                key={id}
                value={id}
              >
                <Radio.Content className="flex w-full min-w-0 flex-row items-center gap-2 border border-border bg-surface p-2 data-[selected=true]:border-accent data-[selected=true]:bg-accent-soft">
                  <PersonAvatar name={displayName} size="sm" url={avatarUrl} />
                  <span className="min-w-0 flex-1 wrap-anywhere">
                    {displayName}
                    {block === null ? null : (
                      <Description className="block">
                        {BLOCKS[block]}
                      </Description>
                    )}
                  </span>
                  <Radio.Control>
                    <Radio.Indicator />
                  </Radio.Control>
                </Radio.Content>
              </Radio>
            ))}
          </div>
          <FieldMessage missing="請選一個人" />
        </RadioGroup>
        <TextInput
          check={(text) => (parseReason(text) === null ? "至少 2 個字" : null)}
          hint="至少 2 個字"
          isDisabled={!isOpen}
          isRequired
          label="理由"
          max={TEXT_MAX.reason}
          name="reason"
          onChange={setReason}
          placeholder="為什麼猜是這個人？揭曉時大家都看得到"
          rows={4}
          value={reason}
        />
        <Button isDisabled={!isOpen} isPending={isBusy} type="submit">
          {saved ? "更新猜測" : "送出猜測"}
        </Button>
      </Form>
    </Section>
  );
}

function History() {
  const { game } = usePlayerPage();
  const now = useNow();
  return (
    <Section title="我的歷輪猜測">
      <ul className="flex flex-col gap-3">
        {game.rounds.map((round) => {
          const guess = game.guesses.find(
            ({ roundId }) => roundId === round.id
          );
          const isOver = roundPhase(round, now) === "closed";
          return (
            <li key={round.id}>
              <p className="font-medium">第 {round.number} 輪</p>
              {guess ? (
                <>
                  <p>
                    猜{" "}
                    {guess.target.kind === "player"
                      ? guess.target.displayName
                      : LEFT_NAME}
                  </p>
                  <p className="text-sm whitespace-pre-line text-muted">
                    {guess.reason}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted">
                  {isOver ? "本輪未參與猜測" : "還沒猜"}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
