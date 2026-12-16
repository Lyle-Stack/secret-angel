import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { Link } from "react-router";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import type { Move, PublicReveal } from "../../../shared/reveal";
import { areRoundsOver } from "../../../shared/rounds";
import { formatDateTime } from "../../../shared/time";
import { AsciiProgress } from "../../components/ascii/ascii-progress";
import { Confirm } from "../../components/confirm";
import { Loading, Notice, Section } from "../../components/layout";
import { ListTable } from "../../components/list-table";
import type { Column } from "../../components/list-table";
import { ShortName } from "../../components/person";
import { RoundStatus } from "../../components/round-status";
import { TimeLeft } from "../../components/time-left";
import { Button, buttonVariants } from "../../components/ui/button";
import { useRoundTime } from "../../lib/clock";
import { nameOf } from "../../lib/people";
import { useRun } from "../../lib/use-run";
import { Uncover } from "../show/parts";
import { ResultsView } from "../show/results-view";
import { RevealView } from "../show/reveal-view";
import { useAdminPage } from "./shell";

/** Screen 7. */
export function RevealPage() {
  const { data } = useAdminPage();
  switch (data.event.status) {
    case "draft": {
      return <Notice title="活動啟動，而且所有輪次結束後，才能開始揭曉" />;
    }
    case "active": {
      return <Preparation />;
    }
    default: {
      return <Running />;
    }
  }
}

function ProjectorLink() {
  const { key } = useAdminPage();
  return (
    <Link
      className={buttonVariants({ size: "sm", variant: "outline" })}
      rel="noreferrer"
      target="_blank"
      to={`/stage/${key.eventId}`}
    >
      開啟投影頁
    </Link>
  );
}

function Preparation() {
  const { data, key } = useAdminPage();
  const begin = useMutation(api.admin.reveal.begin);
  const { isBusy, run } = useRun();
  const { players, rounds } = data;
  const present = players.filter(({ hasLeft }) => !hasLeft);
  const left = players.filter(({ hasLeft }) => hasLeft);
  const isOver = areRoundsOver(rounds, useRoundTime(rounds));
  const endsAt = Math.max(...rounds.map((round) => round.endsAt));

  return (
    <>
      <Section actions={<ProjectorLink />} title="各輪完成度">
        <ul className="flex flex-col gap-2">
          {rounds.map((round) => (
            <li className="flex flex-wrap items-center gap-2" key={round.id}>
              第 {round.number} 輪 <RoundStatus round={round} />
              <span className="tabular-nums">
                已猜{" "}
                {
                  present.filter(({ id }) => round.guessedBy.includes(id))
                    .length
                }{" "}
                / {present.length}
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="開始揭曉">
        {isOver ? (
          <>
            <p>開始前請確認：</p>
            <ul className="list-disc ps-5">
              <li>
                有沒有要隱藏的猜測理由或冒險紀錄：
                <Link
                  className="text-primary underline"
                  to={`/admin/${key.eventId}/content`}
                >
                  內容審查
                </Link>
              </li>
              <li>
                已離開的人：
                {left.length === 0
                  ? "沒有"
                  : left
                      .map(({ countsInScore, name }) =>
                        countsInScore ? name : `${name}（不納入計分）`
                      )
                      .join("、")}
                。開始之後就不能再改「納入計分」。
              </li>
              <li>投影頁已經打開，這一頁不要投影出去。</li>
            </ul>
            <div>
              <Confirm
                action="開始揭曉"
                onConfirm={() => run(() => begin(key))}
                title="開始揭曉？"
                trigger={<Button isPending={isBusy}>開始揭曉</Button>}
              >
                照片、心得、名稱、配對和配分都會鎖定。揭曉第一筆之前，還可以返回。
              </Confirm>
            </div>
          </>
        ) : (
          <Notice status="primary" title="最後一輪還沒結束">
            {formatDateTime(endsAt)} 結束，還有 <TimeLeft until={endsAt} />
          </Notice>
        )}
      </Section>
    </>
  );
}

function Running() {
  const { key } = useAdminPage();
  const view = useQuery(api.reveal.view, key);
  if (view === undefined) {
    return <Loading />;
  }
  return (
    <>
      {view.results ? (
        <>
          <Closing />
          <ResultsView results={view.results} />
        </>
      ) : null}
      {view.reveal ? (
        <>
          <Controls reveal={view.reveal} />
          <p className="text-sm text-muted-foreground">大家現在看到的畫面：</p>
          <RevealView reveal={view.reveal} />
        </>
      ) : null}
    </>
  );
}

/** After the results: who may still look. */
function Closing() {
  const { data, key } = useAdminPage();
  const setClosed = useMutation(api.admin.events.setClosed);
  const { isBusy, run } = useRun();
  return (
    <Section
      actions={
        <>
          <ProjectorLink />
          {data.event.isClosed ? (
            <Button
              isPending={isBusy}
              onClick={() =>
                run(() => setClosed({ ...key, isClosed: false }), "已重新開放")
              }
              size="sm"
            >
              重新開放
            </Button>
          ) : (
            <Confirm
              action="關閉"
              isDanger
              onConfirm={() =>
                run(() => setClosed({ ...key, isClosed: true }), "活動已關閉")
              }
              title="關閉活動？"
              trigger={
                <Button isPending={isBusy} size="sm" variant="destructive">
                  關閉活動
                </Button>
              }
            >
              參加者的連結都會停用，正在看的人也會馬上看不到。內容都還在，隨時可以重新開放。
            </Confirm>
          )}
        </>
      }
      title="活動結束後"
    >
      {data.event.isClosed ? (
        <Notice status="warning" title="活動已關閉">
          參加者現在看不到名字、留言和照片，只有主辦人看得到。
        </Notice>
      ) : (
        <Notice status="success" title="開放回顧中">
          參加者登入後可以看全部內容。大家看完之後，可以把活動關閉。
        </Notice>
      )}
    </Section>
  );
}

function Controls({ reveal }: { reveal: PublicReveal }) {
  const { key } = useAdminPage();
  const move = useMutation(api.admin.reveal.move);
  const cancel = useMutation(api.admin.reveal.cancel);
  const control = useQuery(api.admin.reveal.control, key);
  const { isBusy, run } = useRun();
  const { position, size, stage } = reveal;
  const isDone = position.shown === size;
  const isSummary = stage.kind === "summary";
  const isAtStart = position.stage === 0 && position.shown === 0;

  function press(to: Move) {
    const { shown, stage: at } = position;
    void run(() => move({ ...key, from: { shown, stage: at }, move: to }));
  }

  return (
    <Section
      actions={
        <>
          <ProjectorLink />
          {control && !control.everRevealed ? (
            <Confirm
              action="返回"
              onConfirm={() => run(() => cancel(key), "已返回進行中")}
              title="返回進行中？"
              trigger={
                <Button disabled={isBusy} size="sm" variant="ghost">
                  返回
                </Button>
              }
            >
              還沒揭曉任何一筆，所以可以返回修改，再重新開始。
            </Confirm>
          ) : null}
        </>
      }
      title="控制台"
    >
      {isSummary ? (
        <p>結算總覽</p>
      ) : (
        <AsciiProgress
          className="flex-wrap"
          label={`${
            stage.kind === "round" ? `第 ${stage.number} 輪` : "終極真相"
          } ${position.shown} / ${size}`}
          showValue={false}
          value={size === 0 ? 100 : (position.shown / size) * 100}
          variant="shade"
        />
      )}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <Button
          className="col-span-2"
          disabled={isDone || isBusy}
          onClick={() => press("next")}
          size="lg"
        >
          揭曉下一筆
        </Button>
        <Button
          disabled={isAtStart || isBusy}
          onClick={() => press("back")}
          size="lg"
          variant="ghost"
        >
          回到上一筆
        </Button>
        <Button
          disabled={isDone || isBusy}
          onClick={() => press("all")}
          size="lg"
          variant="secondary"
        >
          本輪一鍵全開
        </Button>
        {isSummary ? null : (
          <Button
            className="col-span-2"
            disabled={!isDone || isBusy}
            onClick={() => press("stage")}
            size="lg"
            variant={isDone ? "default" : "outline"}
          >
            進入下一階段
          </Button>
        )}
      </div>
      {isSummary ? null : <Preview />}
      {isSummary && control ? (
        <Publish control={control} reveal={reveal} />
      ) : null}
    </Section>
  );
}

/** The next step, hidden until asked for: the organizer plays too. */
function Preview() {
  const { key } = useAdminPage();
  const [isShown, setIsShown] = useState(false);
  const next = useQuery(api.admin.reveal.preview, isShown ? key : "skip");
  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        onClick={() => setIsShown(!isShown)}
        size="sm"
        variant={isShown ? "secondary" : "outline"}
      >
        {isShown ? "隱藏下一筆" : "預覽下一筆（會暴雷）"}
      </Button>
      {isShown && next === null ? (
        <p className="text-muted-foreground">這個階段已經全部揭曉</p>
      ) : null}
      {isShown && next?.kind === "guess" ? (
        <div>
          <p>
            {nameOf(next.guesser)} 猜 {nameOf(next.target)}
          </p>
          <div className="text-sm whitespace-pre-line text-muted-foreground">
            <Uncover covered={next.reason}>{(text) => text}</Uncover>
          </div>
        </div>
      ) : null}
      {isShown && next?.kind === "truth" ? (
        <p>
          {nameOf(next.ward)} 的小天使是 {nameOf(next.angel)}
        </p>
      ) : null}
    </div>
  );
}

function Publish({
  control: { championId, tied },
  reveal,
}: {
  control: FunctionReturnType<typeof api.admin.reveal.control>;
  reveal: PublicReveal;
}) {
  const { key } = useAdminPage();
  const setChampion = useMutation(api.admin.reveal.setChampion);
  const finish = useMutation(api.admin.reveal.finish);
  const { isBusy, run } = useRun();
  const isUndecided = reveal.tiedForFirst.length > 0;
  const columns: Column<PublicReveal["board"][number] & { id: string }>[] = [
    {
      cell: ({ person }) => <ShortName name={nameOf(person)} />,
      header: "姓名",
      id: "name",
      isRowHeader: true,
    },
    { cell: ({ total }) => total, header: "總分", id: "total" },
    {
      cell: ({ namedCount, namedPeople }) => (
        <>
          {namedPeople} 人
          <br />
          {namedCount} 次
        </>
      ),
      header: "被點名",
      id: "named",
    },
    {
      align: "end",
      cell: ({ playerId }) => {
        const isChampion = playerId === championId;
        return (
          <Button
            disabled={isBusy}
            onClick={() =>
              run(() =>
                setChampion({
                  ...key,
                  playerId: isChampion ? null : (playerId as Id<"players">),
                })
              )
            }
            size="sm"
            variant={isChampion ? "default" : "outline"}
          >
            {isChampion ? "總冠軍（按一下取消）" : "指定為總冠軍"}
          </Button>
        );
      },
      header: "現場投票",
      id: "champion",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {tied.length > 0 ? (
        <>
          <Notice status="warning" title="並列第一，請現場投票決定總冠軍" />
          <ListTable
            label="並列第一"
            columns={columns}
            rows={reveal.board
              .filter(({ playerId }) => tied.includes(playerId))
              .map((row) => ({ ...row, id: row.playerId }))}
          />
        </>
      ) : null}
      <div>
        <Confirm
          action="公布"
          onConfirm={() => run(() => finish(key), "已公布最終排名")}
          title={isUndecided ? "還沒指定總冠軍，仍要公布？" : "公布最終排名？"}
          trigger={
            <Button isPending={isBusy} size="lg">
              公布最終排名並開放全場回顧
            </Button>
          }
        >
          {isUndecided ? "會以並列第一公布，之後不能再指定。" : null}
          公布後不能退回，所有人都能自由瀏覽全部內容。
        </Confirm>
      </div>
    </div>
  );
}
