import { useMutation } from "convex/react";
import { memo, useState } from "react";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { targetBlock } from "../../../shared/guessing";
import { TEXT_MAX } from "../../../shared/limits";
import { roundPhase } from "../../../shared/rounds";
import { parseReason } from "../../../shared/text";
import { formatDateTime } from "../../../shared/time";
import { Notice, Section } from "../../components/layout";
import { LEFT_NAME, PersonAvatar } from "../../components/person";
import { TextInput } from "../../components/text-input";
import { TimeLeft } from "../../components/time-left";
import { Button } from "../../components/ui/button";
import { Field, FieldError, Form, LABEL } from "../../components/ui/field";
import { RadioCard, RadioGroup } from "../../components/ui/radio-group";
import { useRoundTime } from "../../lib/clock";
import { useRun } from "../../lib/use-run";
import { usePlayerPage } from "./shell";
import type { PlayerPage } from "./shell";

type Guess = PlayerPage["game"]["guesses"][number];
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
  const now = useRoundTime(game.rounds);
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
      <Notice status="primary" title={`第 ${next.number} 輪還沒開始`}>
        {formatDateTime(next.startsAt)} 開始
      </Notice>
    ) : (
      <Notice status="primary" title="所有輪次已結束，等待揭曉" />
    );
  }
  const isOpen = roundPhase(shown, now) === "open";
  return (
    <>
      {isOpen ? null : (
        <Notice status="warning" title={`第 ${shown.number} 輪已經截止`}>
          <p>還沒送出的內容不會計入。</p>
          {open ? (
            <Button
              className="mt-2"
              onClick={() => setKeptId(open.id)}
              size="sm"
            >
              前往第 {open.number} 輪
            </Button>
          ) : null}
        </Notice>
      )}
      <GuessForm isOpen={isOpen} key={shown.id} round={shown} />
    </>
  );
}

function GuessForm({ isOpen, round }: { isOpen: boolean; round: Round }) {
  const { game, token } = usePlayerPage();
  const saveGuess = useMutation(api.player.saveGuess);
  const { isBusy, run } = useRun();
  const saved = game.guesses.find((guess) => guess.roundId === round.id);
  const [targetId, setTargetId] = useState(() => targetOf(saved));
  const [reason, setReason] = useState(saved?.reason ?? "");

  return (
    <Section title={`第 ${round.number} 輪：誰是我的小天使？`}>
      <p className="text-sm text-muted-foreground">
        {formatDateTime(round.endsAt)} 截止
        {isOpen ? (
          <>
            ，還有 <TimeLeft until={round.endsAt} />
          </>
        ) : null}
      </p>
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
        <Target
          isOpen={isOpen}
          onChange={setTargetId}
          roundId={round.id}
          value={targetId}
        />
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
        <Button disabled={!isOpen} isPending={isBusy} type="submit">
          {saved ? "更新猜測" : "送出猜測"}
        </Button>
      </Form>
    </Section>
  );
}

/** Apart from the text: up to 30 pictures are not drawn again for a letter. */
const Target = memo(TargetField);

function TargetField({
  isOpen,
  onChange,
  roundId,
  value,
}: {
  isOpen: boolean;
  onChange: (id: Id<"players">) => void;
  roundId: Round["id"];
  value: Id<"players"> | null;
}) {
  const { game } = usePlayerPage();
  const saved = game.guesses.find((guess) => guess.roundId === roundId);
  const people = game.people.map((person) => ({
    ...person,
    block: targetBlock(person, {
      guesserId: "",
      maxPerTarget: game.maxGuessesPerTarget ?? undefined,
      others: game.guesses.flatMap((guess) =>
        guess !== saved && guess.target.kind === "player"
          ? [guess.target.id]
          : []
      ),
      present: targetOf(saved) ?? undefined,
    }),
  }));
  return (
    <>
      {people.every(({ block }) => block !== null) ? (
        <Notice status="warning" title="沒有可以選的人了，請通知主辦人" />
      ) : null}
      <Field
        disabled={!isOpen}
        name="target"
        validate={(chosen) => (chosen ? null : "請選一個人")}
      >
        <span className={LABEL} id="target-label">
          我猜是
        </span>
        <RadioGroup
          aria-labelledby="target-label"
          className="grid grid-cols-2 gap-2"
          onValueChange={(id) => onChange(id as Id<"players">)}
          value={value}
        >
          {people.map(({ avatarUrl, block, displayName, id }) => (
            <RadioCard disabled={block !== null} key={id} value={id}>
              <PersonAvatar id={id} size="sm" url={avatarUrl} />
              <span className="min-w-0 flex-1 wrap-anywhere">
                {displayName}
                {block === null ? null : (
                  <span className="block text-sm text-muted-foreground">
                    {BLOCKS[block]}
                  </span>
                )}
              </span>
            </RadioCard>
          ))}
        </RadioGroup>
        <FieldError />
      </Field>
    </>
  );
}

function targetOf(guess: Guess | undefined): Id<"players"> | null {
  return guess?.target.kind === "player" ? guess.target.id : null;
}

function History() {
  const { game } = usePlayerPage();
  const now = useRoundTime(game.rounds);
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
                  <p className="text-sm whitespace-pre-line text-muted-foreground">
                    {guess.reason}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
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
