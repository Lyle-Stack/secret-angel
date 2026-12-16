import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import { Loading, Nothing, Section } from "../../components/layout";
import { ListTable } from "../../components/list-table";
import type { Column } from "../../components/list-table";
import { ShortName } from "../../components/person";
import { Photo } from "../../components/photo";
import { Toggle } from "../../components/toggle";
import { Button } from "../../components/ui/button";
import { useRun } from "../../lib/use-run";
import { AnswersButton, useAdminPage } from "./shell";

type Content = FunctionReturnType<typeof api.admin.content.list>;
type Guess = Content["guesses"][number];
type Log = Content["logs"][number];

/** Every text the reveal will show, each with a switch to cover it. */
export function ContentPage() {
  const { key } = useAdminPage();
  const [isShown, setIsShown] = useState(false);
  const content = useQuery(api.admin.content.list, isShown ? key : "skip");
  return (
    <Section
      actions={<AnswersButton isShown={isShown} onChange={setIsShown} />}
      title="內容審查"
    >
      <p className="text-sm text-muted-foreground">
        隱藏後照常計分，大家看到的是「此內容已由主辦人隱藏」。隨時可以恢復。
      </p>
      {isShown ? null : (
        <Nothing title="內容先遮住了">
          裡面看得到誰猜了誰，你也要玩的話，可以請沒有參加的人幫忙看
        </Nothing>
      )}
      {isShown && content === undefined ? <Loading /> : null}
      {isShown && content ? <Texts content={content} /> : null}
    </Section>
  );
}

function Texts({ content: { guesses, logs } }: { content: Content }) {
  const { data, key } = useAdminPage();
  const setHidden = useMutation(api.admin.content.setHidden);
  const { isBusy, run } = useRun();
  const [kind, setKind] = useState<"guesses" | "logs">("guesses");

  const nameOf = (id: string) =>
    data.players.find((player) => player.id === id)?.name ?? "";
  const roundOf = (guess: Guess) =>
    data.rounds.find(({ id }) => id === guess.roundId)?.number ?? 0;

  const guessColumns: Column<Guess>[] = [
    {
      cell: roundOf,
      header: "輪次",
      id: "round",
    },
    {
      cell: ({ guesserId, targetId }) => (
        <>
          <ShortName name={nameOf(guesserId)} />
          <div className="flex gap-1">
            <span className="text-muted-foreground">猜</span>
            <ShortName name={nameOf(targetId)} />
          </div>
        </>
      ),
      header: "誰猜誰",
      id: "who",
      isRowHeader: true,
    },
    {
      cell: ({ reason }) => <Words text={reason} />,
      grows: true,
      header: "理由",
      id: "reason",
    },
    {
      cell: ({ guesserId, id, isHidden }) => (
        <Toggle
          isDisabled={isBusy}
          isSelected={isHidden}
          label={`隱藏 ${nameOf(guesserId)} 的理由`}
          onChange={(next) =>
            run(() =>
              setHidden({ ...key, isHidden: next, target: { guessId: id } })
            )
          }
        />
      ),
      header: "隱藏",
      id: "hidden",
    },
  ];
  const logColumns: Column<Log>[] = [
    {
      cell: ({ angelId }) => <ShortName name={nameOf(angelId)} />,
      header: "小天使",
      id: "who",
      isRowHeader: true,
    },
    {
      cell: ({ photoUrl }) =>
        photoUrl === null ? (
          "沒有"
        ) : (
          <Photo alt="冒險照片" isThumbnail url={photoUrl} />
        ),
      header: "照片",
      id: "photo",
    },
    {
      cell: ({ text }) => <Words text={text || "（沒有寫）"} />,
      grows: true,
      header: "心得",
      id: "text",
    },
    {
      cell: ({ angelId, id, isHidden }) => (
        <Toggle
          isDisabled={isBusy}
          isSelected={isHidden}
          label={`隱藏 ${nameOf(angelId)} 的冒險紀錄`}
          onChange={(next) =>
            run(() =>
              setHidden({ ...key, isHidden: next, target: { logId: id } })
            )
          }
        />
      ),
      header: "隱藏",
      id: "hidden",
    },
  ];

  return (
    <>
      <fieldset aria-label="要看哪一種內容" className="flex gap-2">
        {(
          [
            ["guesses", `猜測理由 ${guesses.length}`],
            ["logs", `冒險紀錄 ${logs.length}`],
          ] as const
        ).map(([each, text]) => (
          <Button
            aria-pressed={kind === each}
            key={each}
            onClick={() => setKind(each)}
            size="sm"
            variant={kind === each ? "default" : "ghost"}
          >
            {text}
          </Button>
        ))}
      </fieldset>
      {kind === "guesses" ? (
        <ListTable
          label="猜測理由"
          columns={guessColumns}
          rows={guesses.toSorted((a, b) => roundOf(a) - roundOf(b))}
          empty={<Nothing title="還沒有人猜" />}
        />
      ) : (
        <ListTable
          label="冒險紀錄"
          columns={logColumns}
          rows={logs}
          empty={<Nothing title="還沒有人寫" />}
        />
      )}
    </>
  );
}

function Words({ text }: { text: string }) {
  return <p className="min-w-36 whitespace-pre-line">{text}</p>;
}
