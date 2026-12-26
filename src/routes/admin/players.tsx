import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { MAX_PLAYERS, TEXT_MAX } from "../../../shared/limits";
import { Confirm } from "../../components/confirm";
import { FormModal } from "../../components/form-modal";
import { Nothing, Section } from "../../components/layout";
import { ListTable } from "../../components/list-table";
import type { Column } from "../../components/list-table";
import { PersonAvatar } from "../../components/person";
import { RowMenu } from "../../components/row-menu";
import { TextInput } from "../../components/text-input";
import { Toggle } from "../../components/toggle";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { copy } from "../../lib/copy";
import { allInvitesText, inviteText } from "../../lib/invites";
import type { Invite } from "../../lib/invites";
import { siteLink } from "../../lib/site-link";
import { useRun } from "../../lib/use-run";
import { ImportSection } from "./import-section";
import { useAdminPage } from "./shell";
import type { EventData } from "./shell";
import { StartSection } from "./start-section";

type Player = EventData["players"][number];
type Invites = ReadonlyMap<
  Id<"players">,
  Invite & { pinChangedAt: number | null }
>;
type Asked = "remove" | "rename" | "reset";

/** Screen 3. */
export function PlayersPage() {
  const { data, key } = useAdminPage();
  const { event, players } = data;
  const readCredentials = useMutation(api.admin.players.credentials);
  const { isBusy, run } = useRun();
  const [loaded, setLoaded] = useState<Invites | null>(null);
  const isDraft = event.status === "draft";

  // Someone got a new PIN since, here or in another window: read them again.
  const isStale = players.some(({ id, pinChangedAt }) => {
    const invite = loaded?.get(id);
    return invite !== undefined && invite.pinChangedAt !== pinChangedAt;
  });
  const invites = isStale ? null : loaded;

  // By who is on the roster now: somebody may have been renamed or deleted.
  const shown = players.flatMap(({ id, name }) => {
    const invite = invites?.get(id);
    return invite ? [{ ...invite, name }] : [];
  });

  async function load() {
    const rows = await readCredentials(key);
    setLoaded(new Map(rows.map((row) => [row.playerId, row])));
  }

  return (
    <>
      {isDraft ? (
        // What it found missing is forgotten when the roster grows.
        <StartSection key={players.length} />
      ) : null}
      {isDraft ? <ImportSection onImported={() => setLoaded(null)} /> : null}
      <Section
        actions={
          <>
            <Button
              onClick={() => copy(siteLink(`/e/${event.code}`), "活動連結")}
              size="sm"
              variant="outline"
            >
              複製活動連結
            </Button>
            {invites === null ? (
              <Button
                disabled={players.length === 0}
                isPending={isBusy}
                onClick={() => run(load)}
                size="sm"
                variant="outline"
              >
                顯示連結和密碼
              </Button>
            ) : (
              <>
                <Button
                  onClick={() =>
                    copy(allInvitesText(event.name, shown), "全員文案")
                  }
                  size="sm"
                  variant="outline"
                >
                  複製全員文案
                </Button>
                <Button
                  onClick={() => setLoaded(null)}
                  size="sm"
                  variant="outline"
                >
                  隱藏密碼
                </Button>
              </>
            )}
          </>
        }
        title={`名單 ${players.length} / ${MAX_PLAYERS}`}
      >
        <Roster
          invites={invites}
          onPinChanged={() => (invites === null ? Promise.resolve() : load())}
        />
      </Section>
    </>
  );
}

function Roster({
  invites,
  onPinChanged,
}: {
  invites: Invites | null;
  onPinChanged: () => Promise<void>;
}) {
  const { data, key } = useAdminPage();
  const { event, players, rounds } = data;
  const setLeft = useMutation(api.admin.players.setLeft);
  const { isBusy, run } = useRun();
  const [asked, setAsked] = useState<{ player: Player; what: Asked } | null>(
    null
  );
  const isActive = event.status === "active";
  const isEditable = event.status === "draft" || isActive;

  /** SPEC section 6: the second switch exists only while the first is on. */
  function change(player: Player, hasLeft: boolean, countsInScore: boolean) {
    void run(() =>
      setLeft({ ...key, countsInScore, hasLeft, playerId: player.id })
    );
  }

  const columns: Column<Player>[] = [
    {
      cell: ({ avatarUrl, displayName, id, isOrganizer, name }) => (
        <div className="flex items-center gap-2">
          <PersonAvatar id={id} size="sm" url={avatarUrl} />
          {/* In full: nowhere else can the organizer read the second one. */}
          <div className="max-w-[18rem] min-w-24 wrap-anywhere whitespace-normal">
            <p className="font-medium">{name}</p>
            {displayName === null || displayName === name ? null : (
              <p className="text-xs text-muted-foreground">
                顯示為「{displayName}」
              </p>
            )}
            {isOrganizer ? <Badge>活動管理員</Badge> : null}
          </div>
        </div>
      ),
      header: "姓名",
      id: "name",
      isRowHeader: true,
    },
    ...(invites ? [inviteColumn(event.name, invites)] : []),
    ...(event.status === "draft"
      ? []
      : ([
          {
            cell: ({ id }) => (
              <span className="tabular-nums">
                {rounds.filter((r) => r.guessedBy.includes(id)).length} /{" "}
                {rounds.length}
              </span>
            ),
            header: "已猜",
            id: "guessed",
          },
          {
            cell: (player) => (
              <Toggle
                isDisabled={
                  isBusy ||
                  (!isActive && player.hasLeft && !player.countsInScore)
                }
                isSelected={player.hasLeft}
                label={`${player.name} 已離開`}
                onChange={(hasLeft) => change(player, hasLeft, true)}
              />
            ),
            header: "已離開",
            id: "left",
          },
        ] satisfies Column<Player>[])),
    // Everybody counts until somebody leaves.
    ...(players.some(({ hasLeft }) => hasLeft)
      ? ([
          {
            cell: (player) =>
              player.hasLeft ? (
                <div className="flex flex-col items-start gap-1">
                  <Toggle
                    isDisabled={isBusy || !isActive}
                    isSelected={player.countsInScore}
                    label={`${player.name} 納入計分`}
                    onChange={(counts) => change(player, true, counts)}
                  />
                  <span className="max-w-[9em] text-xs whitespace-normal text-muted-foreground">
                    {player.countsInScore
                      ? `關掉的話，有 ${player.relatedGuesses ?? 0} 筆猜測會不計分`
                      : `有 ${player.relatedGuesses ?? 0} 筆猜測不計分`}
                  </span>
                </div>
              ) : (
                "是"
              ),
            header: "納入計分",
            id: "counts",
          },
        ] satisfies Column<Player>[])
      : []),
    {
      align: "end",
      cell: (player) => (
        <RowMenu
          items={[
            ...(isEditable ? [{ id: "rename" as const, text: "改名" }] : []),
            { id: "reset", text: "重設密碼" },
            ...(isEditable
              ? [{ id: "remove" as const, isDanger: true, text: "刪除" }]
              : []),
          ]}
          label={`${player.name} 的操作`}
          onAction={(what) => setAsked({ player, what })}
        />
      ),
      header: "操作",
      id: "actions",
      isHeaderHidden: true,
    },
  ];

  return (
    <>
      <ListTable
        label="名單"
        columns={columns}
        rows={players}
        empty={<Nothing title="還沒有人">先從上面匯入名單</Nothing>}
      />
      {asked ? (
        <PlayerDialog
          key={asked.what}
          onClose={() => setAsked(null)}
          onPinChanged={onPinChanged}
          player={asked.player}
          what={asked.what}
        />
      ) : null}
    </>
  );
}

function inviteColumn(eventName: string, invites: Invites): Column<Player> {
  return {
    cell: ({ id, name }) => {
      const invite = invites.get(id);
      if (invite?.pin === null) {
        return "要重設";
      }
      return invite ? (
        <div className="flex items-center gap-2">
          <span className="tabular-nums">{invite.pin}</span>
          <Button
            onClick={() =>
              copy(inviteText(eventName, { ...invite, name }), `${name} 的文案`)
            }
            size="sm"
            variant="outline"
          >
            複製文案
          </Button>
        </div>
      ) : null;
    },
    header: "密碼",
    id: "pin",
  };
}

function PlayerDialog({
  onClose,
  onPinChanged,
  player,
  what,
}: {
  onClose: () => void;
  onPinChanged: () => Promise<void>;
  player: Player;
  what: Asked;
}) {
  const { data, key } = useAdminPage();
  const resetPin = useMutation(api.admin.players.resetPin);
  const remove = useMutation(api.admin.players.remove);
  const { run } = useRun();

  if (what === "rename") {
    return <RenameForm onClose={onClose} player={player} />;
  }
  return what === "reset" ? (
    <Confirm
      action="重設密碼"
      onClose={onClose}
      onConfirm={() =>
        run(async () => {
          await resetPin({ ...key, playerId: player.id });
          await onPinChanged();
        }, `${player.name} 有新密碼了`)
      }
      title={`重設 ${player.name} 的密碼？`}
    >
      會產生新的 4 碼密碼，並登出這個人的所有裝置。連結不變。
    </Confirm>
  ) : (
    <Confirm
      action="刪除"
      isDanger
      onClose={onClose}
      onConfirm={() =>
        run(
          () => remove({ ...key, playerId: player.id }),
          `已刪除 ${player.name}`
        )
      }
      title={`刪除 ${player.name}？`}
    >
      {data.event.status === "draft"
        ? "守護這個人的小天使會變成還沒配對。"
        : "系統會自動把配對接好，所以有人的小主人會換人。這個人的照片和心得也會刪除，無法復原。猜過別人或被猜過的人不能刪除，請改用「已離開」。"}
    </Confirm>
  );
}

function RenameForm({
  onClose,
  player,
}: {
  onClose: () => void;
  player: Player;
}) {
  const { key } = useAdminPage();
  const rename = useMutation(api.admin.players.rename);
  const { errors, isBusy, run } = useRun({ "name-taken": "name" });
  const [name, setName] = useState(player.name);
  return (
    <FormModal
      errors={errors}
      isBusy={isBusy}
      onClose={onClose}
      onSave={() => run(() => rename({ ...key, name, playerId: player.id }))}
      title="改真實姓名"
    >
      <TextInput
        hint="改名後，用活動連結登入時要輸入新的名字"
        isRequired
        label="真實姓名"
        max={TEXT_MAX.name}
        name="name"
        onChange={setName}
        value={name}
      />
    </FormModal>
  );
}
