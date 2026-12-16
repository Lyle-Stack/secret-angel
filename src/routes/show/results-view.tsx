import { Accordion, SearchField, Surface } from "@heroui/react";
import { useState } from "react";

import type { PublicResults, ResultRow } from "../../../shared/results";
import { Nothing, Section } from "../../components/layout";
import { nameOf } from "../../lib/people";
import { DeedDetails, Portrait, PublicAvatar, Uncover } from "./parts";
import { Verdict } from "./reveal-view";

const MEDALS = ["🥇", "🥈", "🥉"];

/** Screen 13. */
export function ResultsView({ results }: { results: PublicResults }) {
  const { chains, isByVote, rows, wall } = results;
  return (
    <div className="flex flex-col gap-4">
      <Podium isByVote={isByVote} rows={rows} />
      <Section title="積分表">
        <Accordion allowsMultipleExpanded variant="surface">
          {rows.map((row) => (
            <ScoreRow key={row.playerId} row={row} />
          ))}
        </Accordion>
      </Section>
      <Section title="傳愛鏈">
        {chains.map((chain, index) => (
          <p className="wrap-anywhere" key={index}>
            {[...chain, ...chain.slice(0, 1)].map(nameOf).join(" → ")}
          </p>
        ))}
      </Section>
      <Wall wall={wall} />
    </div>
  );
}

function Wall({ wall }: { wall: PublicResults["wall"] }) {
  const [wanted, setWanted] = useState("");
  const shown = wall.filter(({ angel, mission, ward }) =>
    [
      nameOf(angel),
      nameOf(ward),
      mission.kind === "shown" ? (mission.content?.title ?? "") : "",
    ].some((text) => text.toLowerCase().includes(wanted.trim().toLowerCase()))
  );
  return (
    <Section
      actions={
        <SearchField
          aria-label="找人或任務"
          onChange={setWanted}
          value={wanted}
        >
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input className="w-40" placeholder="找人或任務" />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      }
      title="任務與冒險牆"
    >
      {shown.length === 0 ? <Nothing title="沒有符合的內容" /> : null}
      <ul className="grid items-start gap-2 sm:grid-cols-2">
        {shown.map((deed, index) => (
          <li key={index}>
            <Surface className="flex flex-col gap-2 rounded-2xl p-3">
              <div className="flex items-center gap-2 font-medium">
                <PublicAvatar person={deed.angel} size="sm" />
                <span className="wrap-anywhere">
                  {nameOf(deed.angel)} → {nameOf(deed.ward)}
                </span>
              </div>
              <DeedDetails deed={deed} />
            </Surface>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Podium({
  isByVote,
  rows,
}: {
  isByVote: boolean;
  rows: readonly ResultRow[];
}) {
  return (
    <Section title="頒獎台">
      <ul className="flex flex-wrap justify-center gap-x-8 gap-y-6 py-2">
        {rows
          .filter(({ rank }) => rank <= MEDALS.length)
          .map(({ namedCount, namedPeople, person, playerId, rank, total }) => (
            <li
              className="flex w-36 flex-col items-center gap-1"
              key={playerId}
            >
              <span className="text-4xl">
                <span aria-hidden>{MEDALS[rank - 1]}</span>
                <span className="sr-only">第 {rank} 名</span>
              </span>
              <Portrait isLarge={rank === 1} person={person} />
              <span className="text-xl font-bold tabular-nums">{total} 分</span>
              <span className="text-center text-sm text-muted">
                被 {namedPeople} 人點名 {namedCount} 次
              </span>
            </li>
          ))}
      </ul>
      {isByVote ? (
        <p className="text-center text-sm text-muted">經現場投票決出冠軍</p>
      ) : null}
    </Section>
  );
}

function ScoreRow({ row }: { row: ResultRow }) {
  return (
    <Accordion.Item id={row.playerId}>
      <Accordion.Heading>
        <Accordion.Trigger className="gap-3">
          <span className="w-6 text-end text-muted tabular-nums">
            {row.rank}
          </span>
          <PublicAvatar person={row.person} size="sm" />
          <span className="min-w-0 flex-1 text-start wrap-anywhere">
            {nameOf(row.person)}
          </span>
          <span className="font-semibold tabular-nums">{row.total} 分</span>
          <Accordion.Indicator className="ms-0" />
        </Accordion.Trigger>
      </Accordion.Heading>
      <Accordion.Panel>
        <Accordion.Body className="flex flex-col gap-4">
          <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
            <Fact
              label="猜中"
              value={`${row.correctCount} 次，+${row.correct}`}
            />
            <Fact
              label="被認出"
              value={`${row.recognisedCount} 次，+${row.recognised}`}
            />
            <Fact label="搶分" value={`${row.decoyCount} 次，+${row.decoy}`} />
            <Fact
              label="被點名"
              value={`${row.namedPeople} 人，${row.namedCount} 次`}
            />
            <Fact label="真正的小天使" value={nameOf(row.angel)} />
          </dl>
          <div>
            <p className="font-medium">誰猜了我</p>
            {row.namedBy.length === 0 ? (
              <p className="text-muted">沒有人</p>
            ) : (
              <ul>
                {row.namedBy.map(({ person, rounds }, index) => (
                  <li key={index}>
                    {nameOf(person)}（第 {rounds.join("、")} 輪）
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="font-medium">我猜了誰</p>
            {row.guessed.length === 0 ? (
              <p className="text-muted">沒有計分的猜測</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {row.guessed.map(({ isCorrect, reason, round, target }) => (
                  <li key={round}>
                    <p>
                      第 {round} 輪：{nameOf(target)}{" "}
                      <Verdict isCorrect={isCorrect} />
                    </p>
                    <div className="wrap-anywhere whitespace-pre-line text-muted">
                      <Uncover covered={reason}>{(text) => text}</Uncover>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Accordion.Body>
      </Accordion.Panel>
    </Accordion.Item>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium wrap-anywhere">{value}</dd>
    </div>
  );
}
