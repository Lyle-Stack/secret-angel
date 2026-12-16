import { Chip, Surface } from "@heroui/react";

import type {
  GuessCheck,
  GuessItem,
  PublicPerson,
  PublicReveal,
  TruthItem,
} from "../../../shared/reveal";
import { nameOf } from "../../lib/people";
import { Board } from "./board";
import { DeedDetails, Portrait, PublicAvatar, Uncover } from "./parts";

/** Screen 12: the stage and the leaderboard. */
export function RevealView({
  isProjected = false,
  meId,
  reveal,
}: {
  isProjected?: boolean;
  meId?: string;
  reveal: PublicReveal;
}) {
  const { board, position, size, stage } = reveal;
  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] ${
        isProjected ? "min-h-0 flex-1 lg:grid-rows-[minmax(0,1fr)]" : ""
      }`}
    >
      <Surface
        className={`flex min-h-80 min-w-0 flex-col gap-4 rounded-3xl p-4 sm:p-6 ${
          isProjected ? "min-h-0 overflow-y-auto text-xl" : ""
        }`}
        render={(props) => (
          <section {...props} aria-label="揭曉" aria-live="polite" />
        )}
      >
        <h2 className="flex flex-wrap justify-between gap-2 text-muted">
          <span className="font-medium">{titleOf(stage)}</span>
          {size > 0 && position.shown > 0 ? (
            <span className="tabular-nums">
              第 {position.shown} / {size}{" "}
              {stage.kind === "truth" ? "位" : "筆"}
            </span>
          ) : null}
        </h2>
        <Stage isProjected={isProjected} reveal={reveal} />
      </Surface>
      <Board board={board} isProjected={isProjected} meId={meId} />
    </div>
  );
}

function titleOf(stage: PublicReveal["stage"]): string {
  if (stage.kind === "round") {
    return `第 ${stage.number} 輪`;
  }
  return stage.kind === "truth" ? "終極真相" : "結算總覽";
}

function introOf(stage: PublicReveal["stage"], size: number): string {
  if (stage.kind === "truth") {
    return `到底誰是誰的小天使？共 ${size} 位`;
  }
  return size === 0 ? "本輪沒有猜測" : `準備揭曉，共 ${size} 筆猜測`;
}

function Stage({
  isProjected,
  reveal,
}: {
  isProjected: boolean;
  reveal: PublicReveal;
}) {
  const { items, position, size, stage } = reveal;
  const [first] = items;
  if (stage.kind === "summary") {
    return <Summary isTied={reveal.tiedForFirst.length > 0} />;
  }
  if (first === undefined) {
    return <Announcement text={introOf(stage, size)} title={titleOf(stage)} />;
  }
  if (position.view === "all") {
    return (
      <ul
        // On a projector the rows share the height, one line each.
        className={`grid animate-appear text-base motion-reduce:animate-none ${
          isProjected
            ? "min-h-0 flex-1 auto-rows-[minmax(0,3.5rem)] grid-cols-2 gap-1"
            : "grid-cols-[minmax(0,1fr)] gap-2"
        }`}
      >
        {items.map((item, index) => (
          <li className="min-w-0" key={index}>
            <Surface
              className={`h-full rounded-xl px-3 ${
                isProjected
                  ? "flex min-w-0 items-center gap-3 overflow-hidden"
                  : "py-3"
              }`}
              variant="secondary"
            >
              {item.kind === "guess" ? (
                <GuessRow isProjected={isProjected} item={item} />
              ) : (
                <TruthRow isProjected={isProjected} item={item} />
              )}
            </Surface>
          </li>
        ))}
      </ul>
    );
  }
  // A new key for each step, so that each one makes its entrance.
  const key = `${position.stage}-${position.shown}`;
  return first.kind === "guess" ? (
    <GuessCard item={first} key={key} />
  ) : (
    <TruthCard isProjected={isProjected} item={first} key={key} />
  );
}

function Announcement({ text, title }: { text: string; title: string }) {
  return (
    <div className="m-auto flex animate-appear flex-col items-center gap-3 text-center motion-reduce:animate-none">
      <p className="text-4xl font-bold">{title}</p>
      <p className="text-muted">{text}</p>
    </div>
  );
}

function Summary({ isTied }: { isTied: boolean }) {
  return (
    <Announcement
      text={isTied ? "並列第一（待現場投票）" : "全部揭曉完畢，等待主辦人公布"}
      title="結算總覽"
    />
  );
}

function GuessCard({ item }: { item: GuessItem }) {
  const { guesser, points, reason, target } = item;
  return (
    <div className="m-auto flex w-full max-w-3xl animate-appear flex-col items-center gap-6 motion-reduce:animate-none">
      <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <Portrait isLarge person={guesser} />
        <span className="text-muted">猜 →</span>
        <Portrait isLarge person={target} />
      </div>
      <blockquote className="w-full">
        <Surface
          className="rounded-2xl p-4 wrap-anywhere whitespace-pre-line"
          variant="secondary"
        >
          <Uncover covered={reason}>{(text) => `「${text}」`}</Uncover>
        </Surface>
      </blockquote>
      <p className="text-center font-medium">
        {nameOf(target)} 被點名！暫得{" "}
        <span className="text-success">+{points}</span>
      </p>
    </div>
  );
}

function GuessRow({
  isProjected,
  item: { guesser, points, reason, target },
}: {
  isProjected: boolean;
  item: GuessItem;
}) {
  return (
    <>
      <p
        className={`font-medium ${
          isProjected ? "max-w-3/4 shrink-0 truncate" : "wrap-anywhere"
        }`}
      >
        {nameOf(guesser)} 猜 {nameOf(target)}{" "}
        <span className="text-success">+{points}</span>
      </p>
      <div
        className={`text-sm text-muted ${
          isProjected
            ? "min-w-0 truncate *:truncate"
            : "wrap-anywhere whitespace-pre-line"
        }`}
      >
        <Uncover covered={reason}>{(text) => text}</Uncover>
      </div>
    </>
  );
}

function TruthCard({
  isProjected,
  item,
}: {
  isProjected: boolean;
  item: TruthItem;
}) {
  const { angel, checks, ward } = item;
  return (
    <div
      className={`m-auto flex w-full max-w-3xl animate-appear flex-col motion-reduce:animate-none ${
        isProjected ? "gap-4" : "gap-6"
      }`}
    >
      <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <Portrait isLarge person={ward} />
        <span className="text-center text-muted">的小天使是……</span>
        {/* A moment of suspense. */}
        <div className="animate-appear [animation-delay:1.2s] motion-reduce:animate-none">
          <Portrait isLarge person={angel} />
        </div>
      </div>
      <div
        className={`flex animate-appear flex-col [animation-delay:1.8s] motion-reduce:animate-none ${
          isProjected ? "gap-4" : "gap-6"
        }`}
      >
        <ul
          className={`grid gap-x-6 gap-y-2 ${
            isProjected && checks.length > 2 ? "grid-cols-2 text-lg" : ""
          }`}
        >
          {checks.map((check, index) => (
            <li key={index}>
              <CheckLine
                angel={angel}
                check={check}
                round={index + 1}
                ward={ward}
              />
            </li>
          ))}
        </ul>
        <DeedDetails deed={item} isProjected={isProjected} />
      </div>
    </div>
  );
}

function CheckLine({
  angel,
  check,
  round,
  ward,
}: {
  angel: PublicPerson;
  check: GuessCheck | null;
  round: number;
  ward: PublicPerson;
}) {
  if (!check) {
    return (
      <span className="text-muted">第 {round} 輪：這一輪沒有計分的猜測</span>
    );
  }
  const { isCorrect, pointsCorrect, pointsDecoy, pointsRecognised, target } =
    check;
  if (!isCorrect) {
    return (
      <span>
        第 {round} 輪猜 {nameOf(target)}　<Verdict isCorrect={false} />{" "}
        {nameOf(target)} 保有 +{pointsDecoy}
      </span>
    );
  }
  return (
    <span>
      第 {round} 輪猜 {nameOf(target)}　<Verdict isCorrect /> {nameOf(ward)} +
      {pointsCorrect}，{nameOf(angel)} +{pointsRecognised - pointsDecoy} → 共{" "}
      {pointsRecognised}
    </span>
  );
}

export function Verdict({ isCorrect }: { isCorrect: boolean }) {
  return (
    <Chip color={isCorrect ? "success" : "default"} size="sm" variant="soft">
      {isCorrect ? "猜中！" : "猜錯"}
    </Chip>
  );
}

function TruthRow({
  isProjected,
  item: { angel, checks, ward },
}: {
  isProjected: boolean;
  item: TruthItem;
}) {
  return (
    <div
      className={`flex min-w-0 items-center gap-2 ${
        isProjected ? "" : "flex-wrap"
      }`}
    >
      {isProjected ? null : <PublicAvatar person={angel} size="sm" />}
      <span
        className={`font-medium ${
          isProjected ? "max-w-3/4 shrink-0 truncate" : "wrap-anywhere"
        }`}
      >
        {nameOf(ward)} 的小天使是 {nameOf(angel)}
      </span>
      <span
        className={`text-sm text-muted ${isProjected ? "min-w-0 truncate" : ""}`}
      >
        {checks
          .map((check, index) => {
            const verdict = check?.isCorrect ? "猜中" : "猜錯";
            return `第 ${index + 1} 輪${check ? verdict : "沒有猜測"}`;
          })
          .join("，")}
      </span>
    </div>
  );
}
