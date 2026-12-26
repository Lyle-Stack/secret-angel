import type { ReactNode } from "react";

import type {
  GuessCheck,
  GuessItem,
  PublicPerson,
  PublicReveal,
  TruthItem,
} from "../../../shared/reveal";
import { AsciiSkeleton } from "../../components/ascii/ascii-skeleton";
import { AsciiText } from "../../components/ascii/ascii-text";
import { Frame } from "../../components/frame";
import { useLate } from "../../lib/late";
import { nameOf } from "../../lib/people";
import { Board } from "./board";
import { DeedDetails, Portrait, PublicAvatar, Uncover } from "./parts";

/** When the points of one step may be seen: a truth only once it is out. */
const POINTS_AFTER = { guess: 500, truth: 1800 } as const;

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
  const { items, position, size, stage } = reveal;
  const [first] = items;
  const isSingle = first !== undefined && position.view === "single";
  const board = useLate(
    reveal.board,
    `${position.stage}-${position.shown}`,
    isSingle ? POINTS_AFTER[first.kind] : 0
  );
  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)] gap-4 ${
        isProjected
          ? "min-h-0 flex-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:grid-rows-[minmax(0,1fr)]"
          : "lg:grid-cols-[minmax(0,1fr)_22rem]"
      }`}
    >
      <section
        aria-label="揭曉"
        aria-live="polite"
        className={`relative flex min-h-80 min-w-0 flex-col bg-card px-5 pt-8 pb-6 ${
          isProjected ? "min-h-0 text-xl" : ""
        }`}
      >
        <Frame
          className="text-primary"
          title={
            <>
              <h2 className="inline font-bold">{titleOf(stage)}</h2>
              {size > 0 && position.shown > 0 ? (
                <>
                  <span aria-hidden> ━━ </span>
                  <span className="text-foreground">
                    第 {position.shown} / {size}{" "}
                    {stage.kind === "truth" ? "位" : "筆"}
                  </span>
                </>
              ) : null}
            </>
          }
        />
        <Stage isProjected={isProjected} reveal={reveal} />
      </section>
      <Board
        before={board.before}
        board={board.now}
        isProjected={isProjected}
        meId={meId}
      />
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
    return <AllItems isProjected={isProjected} items={items} />;
  }
  // A new key for each step, so that each one makes its entrance.
  const key = `${position.stage}-${position.shown}`;
  return first.kind === "guess" ? (
    <GuessCard isProjected={isProjected} item={first} key={key} />
  ) : (
    <TruthCard isProjected={isProjected} item={first} key={key} />
  );
}

function Announcement({ text, title }: { text: string; title: string }) {
  return (
    <div className="m-auto flex w-full max-w-md animate-appear flex-col items-center gap-4 text-center motion-reduce:animate-none">
      <AsciiText
        className="text-primary"
        font='900 160px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif'
        fontSize={7}
        text={title}
      />
      <p className="text-muted-foreground">{text}</p>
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

/** Beyond this a projector needs smaller letters to show a reason whole. */
const LONG_REASON = 110;

function GuessCard({
  isProjected,
  item: { guesser, points, reason, target },
}: {
  isProjected: boolean;
  item: GuessItem;
}) {
  const isLong = reason.kind === "shown" && reason.content.length > LONG_REASON;
  return (
    <div className="m-auto flex w-full max-w-3xl flex-col items-center gap-6">
      <div className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <div className="animate-appear motion-reduce:animate-none">
          <Portrait person={guesser} />
        </div>
        <div className="text-center font-bold text-primary">
          猜
          <span
            aria-hidden
            className="block animate-type leading-none motion-reduce:animate-none"
          >
            {isProjected ? "━━━━━━>" : "━━>"}
          </span>
        </div>
        <div className="animate-appear [animation-delay:0.25s] motion-reduce:animate-none">
          <Portrait person={target} />
        </div>
      </div>
      <blockquote
        className={`relative w-full animate-appear bg-secondary px-6 py-5 wrap-anywhere whitespace-pre-line [animation-delay:0.35s] motion-reduce:animate-none ${
          isProjected && !isLong ? "text-2xl/relaxed" : "text-lg"
        }`}
      >
        <Frame />
        <Uncover covered={reason}>{(text) => `「${text}」`}</Uncover>
      </blockquote>
      <p className="relative animate-appear bg-accent px-7 py-4 text-center font-bold [animation-delay:0.5s] motion-reduce:animate-none">
        <Frame className="text-primary" />
        {nameOf(target)} 被點名！暫得{" "}
        <span className="text-primary">+{points}</span>
      </p>
    </div>
  );
}

/** Above this many rows in a column, a projector has one line for each. */
const MAX_TALL_ROWS = 10;

/** A whole stage at once. On a projector two columns share the height. */
function AllItems({
  isProjected,
  items,
}: {
  isProjected: boolean;
  items: PublicReveal["items"];
}) {
  const perColumn = Math.ceil(items.length / 2);
  const isTall = !isProjected || perColumn <= MAX_TALL_ROWS;
  return (
    <ul
      className={`animate-appear text-base/tight motion-reduce:animate-none ${
        isProjected
          ? "grid min-h-0 flex-1 grid-flow-col grid-cols-2 gap-x-6"
          : "flex flex-col"
      }`}
      style={
        isProjected
          ? {
              gridTemplateRows: `repeat(${perColumn}, minmax(0, ${isTall ? 3.5 : 2.25}rem))`,
            }
          : undefined
      }
    >
      {items.map((item, index) => {
        const [title, detail] = linesOf(item);
        return (
          <li
            className={`flex min-w-0 border-b border-border ${
              isTall ? "flex-col justify-center gap-1" : "items-center gap-3"
            } ${isProjected ? "" : "py-3"}`}
            key={index}
          >
            <p
              className={`font-bold ${
                isProjected ? "flex gap-2 whitespace-nowrap" : "wrap-anywhere"
              } ${isTall ? "" : "max-w-3/4 shrink-0"}`}
            >
              {title}
            </p>
            <div
              className={`text-muted-foreground ${
                isProjected
                  ? "min-w-0 truncate *:truncate"
                  : "text-sm wrap-anywhere whitespace-pre-line"
              }`}
            >
              {detail}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Two long names share a line, so that neither pushes the other out. */
function Name({
  isAccent = false,
  person,
}: {
  isAccent?: boolean;
  person: PublicPerson;
}) {
  return (
    <span
      className={`min-w-0 overflow-hidden text-ellipsis ${isAccent ? "text-primary" : ""}`}
    >
      {nameOf(person)}
    </span>
  );
}

function linesOf(item: GuessItem | TruthItem): [ReactNode, ReactNode] {
  if (item.kind === "guess") {
    const { guesser, points, reason, target } = item;
    return [
      <>
        <Name person={guesser} />{" "}
        <span className="text-muted-foreground">猜</span>{" "}
        <Name person={target} /> <span className="text-primary">+{points}</span>
      </>,
      <Uncover covered={reason} key="reason">
        {(text) => text}
      </Uncover>,
    ];
  }
  const { angel, checks, ward } = item;
  return [
    <>
      <Name person={ward} />{" "}
      <span className="shrink-0 text-muted-foreground">的小天使是</span>{" "}
      <Name isAccent person={angel} />
    </>,
    checks
      .map((check, index) => {
        const verdict = check?.isCorrect ? "猜中" : "猜錯";
        return `第 ${index + 1} 輪${check ? verdict : "沒有猜測"}`;
      })
      .join("，"),
  ];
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
    <div className="flex min-h-0 w-full flex-1 flex-col gap-4">
      <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <div className="flex min-w-0 items-center gap-3 max-sm:flex-col max-sm:text-center">
          <PublicAvatar className="size-20" isReveal person={ward} size="lg" />
          <span className="text-xl font-bold wrap-anywhere">
            {nameOf(ward)}
          </span>
        </div>
        <span className="text-center text-base text-muted-foreground">
          的小天使是
        </span>
        <TurningCard>
          <PublicAvatar className="size-20" person={angel} />
          <span className="text-xl font-bold wrap-anywhere text-primary">
            {nameOf(angel)}
          </span>
        </TurningCard>
      </div>
      <div className="flex min-h-0 flex-1 animate-appear flex-col gap-4 [--resolve-delay:2.4s] [animation-delay:1.8s] motion-reduce:animate-none">
        <ul
          className={`grid shrink-0 gap-x-6 border-y border-border py-2 ${
            isProjected ? "text-lg" : "gap-y-2"
          } ${isProjected && checks.length > 2 ? "grid-cols-2" : ""}`}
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
        <DeedDetails deed={item} isProjected={isProjected} isReveal />
      </div>
    </div>
  );
}

/** Noise, until it turns around. For who wants no motion it has turned. */
function TurningCard({ children }: { children: ReactNode }) {
  return (
    <div className="perspective-distant">
      <div className="relative min-h-32 rotate-y-180 animate-turn transform-3d motion-reduce:animate-none">
        <div
          aria-hidden
          className="absolute inset-0 flex items-center justify-center overflow-hidden bg-accent text-primary backface-hidden"
        >
          <AsciiSkeleton
            className="absolute inset-0 opacity-60"
            lines={9}
            variant="block"
          />
          <span className="relative bg-accent px-3 text-4xl font-bold">?</span>
        </div>
        <div className="relative flex min-h-32 rotate-y-180 items-center gap-3 bg-accent p-4 backface-hidden max-sm:flex-col max-sm:text-center">
          <Frame className="text-primary" />
          {children}
        </div>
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
      <span className="text-muted-foreground">
        第 {round} 輪：這一輪沒有計分的猜測
      </span>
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
    <span
      className={isCorrect ? "font-bold text-success" : "text-muted-foreground"}
    >
      {isCorrect ? "[猜中！]" : "[猜錯]"}
    </span>
  );
}
