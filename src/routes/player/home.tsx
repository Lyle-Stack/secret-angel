import { useMutation } from "convex/react";
import { useState } from "react";
import { Link } from "react-router";

import { api } from "../../../convex/_generated/api";
import { TEXT_MAX } from "../../../shared/limits";
import { roundPhase } from "../../../shared/rounds";
import { formatDateTime } from "../../../shared/time";
import { ImagePicker } from "../../components/image-picker";
import { Notice, Section } from "../../components/layout";
import { LEFT_NAME, PersonAvatar } from "../../components/person";
import { Photo } from "../../components/photo";
import { RoundStatus } from "../../components/round-status";
import { TextInput } from "../../components/text-input";
import { TimeLeft } from "../../components/time-left";
import { Button, buttonVariants } from "../../components/ui/button";
import { Form } from "../../components/ui/field";
import { useRoundTime } from "../../lib/clock";
import { preparePhoto } from "../../lib/image";
import { useRun } from "../../lib/use-run";
import { usePlayerPage } from "./shell";

/** Screen 9. Read only once the game no longer runs. */
export function HomePage() {
  const { game, home } = usePlayerPage();
  const isRunning = home.event.status === "active";
  return (
    // As wide as during the game, though the results beside it need more.
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      {isRunning ? (
        <CurrentRound />
      ) : (
        <Notice title="遊戲已經結束，內容不能再修改" />
      )}
      <Ward />
      <Section title="我的任務">
        <p className="text-xl font-bold wrap-anywhere">
          {game.mission?.title ?? "還沒有"}
        </p>
        {game.mission?.body ? (
          <p className="whitespace-pre-line">{game.mission.body}</p>
        ) : null}
        {game.mission?.imageUrl ? (
          <Photo alt="任務配圖" url={game.mission.imageUrl} />
        ) : null}
        {game.mission && isRunning ? (
          <p className="text-sm text-muted-foreground">
            小提醒：邀約時別說這是任務，平常也多約幾位別人，比較不會被猜到你是小天使。
          </p>
        ) : null}
      </Section>
      <AdventureLog isEditable={isRunning} />
      <Rules />
    </div>
  );
}

function CurrentRound() {
  const { game, home } = usePlayerPage();
  const now = useRoundTime(game.rounds);
  if (home.me.hasLeft) {
    return <Notice status="warning" title="你已離開這場活動，不能再猜測" />;
  }
  const open = game.rounds.find((round) => roundPhase(round, now) === "open");
  if (open) {
    const isFilled = game.guesses.some((guess) => guess.roundId === open.id);
    return (
      <Section
        actions={
          <Link
            className={buttonVariants({
              size: "sm",
              variant: isFilled ? "secondary" : "default",
            })}
            to="guess"
          >
            {isFilled ? "修改猜測" : "去猜誰是我的小天使"}
          </Link>
        }
        title={`第 ${open.number} 輪${isFilled ? "：已送出" : "：還沒猜"}`}
      >
        <p>
          {formatDateTime(open.endsAt)} 截止，還有{" "}
          <TimeLeft until={open.endsAt} />
        </p>
      </Section>
    );
  }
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

function Ward() {
  const { ward } = usePlayerPage().game;
  if (ward?.kind !== "player") {
    return <Section title="我的小主人">{ward ? LEFT_NAME : "還沒有"}</Section>;
  }
  const { avatarUrl, displayName, id, name } = ward;
  return (
    <Section title="我的小主人">
      <div className="flex items-center gap-4">
        <PersonAvatar id={id} isReveal size="lg" url={avatarUrl} />
        <div>
          <p className="text-2xl font-bold wrap-anywhere">{displayName}</p>
          {name !== undefined && name !== displayName ? (
            <p className="text-muted-foreground">{name}</p>
          ) : null}
        </div>
      </div>
    </Section>
  );
}

function AdventureLog({ isEditable }: { isEditable: boolean }) {
  const { game, token } = usePlayerPage();
  const saveLog = useMutation(api.player.saveLog);
  const setLogPhoto = useMutation(api.player.setLogPhoto);
  const { isBusy, run } = useRun();
  const saved = game.log?.text ?? "";
  const [text, setText] = useState(saved);
  const photoUrl = game.log?.photoUrl ?? null;

  return (
    <Section title="我的冒險紀錄">
      {isEditable && game.log === null ? (
        <p className="text-muted-foreground">
          完成任務後，上傳一張照片，寫下你的冒險心得吧！
        </p>
      ) : null}
      {photoUrl === null ? null : <Photo alt="冒險照片" url={photoUrl} />}
      {isEditable ? (
        <>
          <div className="flex gap-2">
            <ImagePicker
              label={photoUrl === null ? "上傳照片" : "更換照片"}
              onSend={(bytes) => setLogPhoto({ bytes, token })}
              prepare={preparePhoto}
            />
            {photoUrl === null ? null : (
              <Button
                disabled={isBusy}
                onClick={() =>
                  run(() => setLogPhoto({ bytes: null, token }), "照片已移除")
                }
                size="sm"
                variant="ghost"
              >
                移除照片
              </Button>
            )}
          </div>
          <Form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void run(() => saveLog({ text, token }), "已儲存");
            }}
          >
            <TextInput
              label="心得"
              max={TEXT_MAX.logText}
              name="text"
              onChange={setText}
              placeholder="選填"
              rows={5}
              value={text}
            />
            <Button
              disabled={text.trim() === saved}
              isPending={isBusy}
              type="submit"
            >
              儲存心得
            </Button>
          </Form>
        </>
      ) : (
        <p className="whitespace-pre-line">{saved || "沒有留下心得"}</p>
      )}
      {game.log ? (
        <p className="text-sm text-muted-foreground">
          最後更新：{formatDateTime(game.log.updatedAt)}
        </p>
      ) : null}
    </Section>
  );
}

function Rules() {
  const { game } = usePlayerPage();
  const max = game.maxGuessesPerTarget;
  return (
    <Section title="遊戲規則">
      <ul className="flex flex-col gap-3">
        {game.rounds.map((round) => (
          <li key={round.id}>
            <p className="flex items-center gap-2 font-medium">
              第 {round.number} 輪 <RoundStatus round={round} />
            </p>
            <p className="text-sm text-muted-foreground">
              {formatDateTime(round.startsAt)} 到 {formatDateTime(round.endsAt)}
            </p>
            <p className="text-sm">
              猜中自己的小天使 +{round.pointsCorrect}，被自己的小主人認出 +
              {round.pointsRecognised}，被別人誤猜 +{round.pointsDecoy}
            </p>
          </li>
        ))}
      </ul>
      <p className="text-sm">
        每輪猜一次，截止前可以一直改。
        {max === null || max >= game.rounds.length
          ? "不同輪可以猜同一個人。"
          : `同一個人最多猜 ${max} 次。`}
      </p>
    </Section>
  );
}
