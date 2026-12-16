import { Button, Chip, Label, Switch, toast } from "@heroui/react";
import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { MAX_PLAYERS, TEXT_MAX } from "../../../shared/limits";
import { parseName } from "../../../shared/text";
import { Confirm } from "../../components/confirm";
import { FormModal } from "../../components/form-modal";
import { Section } from "../../components/layout";
import { PersonAvatar } from "../../components/person";
import { TextInput } from "../../components/text-input";
import { allInvitesText, inviteText } from "../../lib/invites";
import type { Invite } from "../../lib/invites";
import { useRun } from "../../lib/use-run";
import { ImportSection } from "./import-section";
import { useAdminPage } from "./shell";
import type { EventData } from "./shell";
import { StartSection } from "./start-section";

type Player = EventData["players"][number];
type Invites = ReadonlyMap<Id<"players">, Invite>;

/** Screen 3. */
export function PlayersPage() {
  const { data, key } = useAdminPage();
  const { event, players } = data;
  const readCredentials = useMutation(api.admin.players.credentials);
  const { isBusy, run } = useRun();
  const [invites, setInvites] = useState<Invites | null>(null);
  const isDraft = event.status === "draft";

  async function load() {
    const rows = await readCredentials(key);
    setInvites(new Map(rows.map((row) => [row.playerId, row])));
  }

  return (
    <>
      {isDraft ? <StartSection /> : null}
      {isDraft ? <ImportSection onImported={() => setInvites(null)} /> : null}
      <Section
        actions={
          <>
            <Button
              onPress={() =>
                copy(`${window.location.origin}/e/${event.code}`, "活動連結")
              }
              size="sm"
              variant="tertiary"
            >
              複製活動連結
            </Button>
            {invites === null ? (
              <Button
                isDisabled={players.length === 0}
                isPending={isBusy}
                onPress={() => run(load)}
                size="sm"
                variant="secondary"
              >
                顯示連結和密碼
              </Button>
            ) : (
              <>
                <Button
                  onPress={() =>
                    copy(
                      allInvitesText(event.name, [...invites.values()]),
                      "全員文案"
                    )
                  }
                  size="sm"
                  variant="secondary"
                >
                  複製全員文案
                </Button>
                <Button
                  onPress={() => setInvites(null)}
                  size="sm"
                  variant="tertiary"
                >
                  隱藏密碼
                </Button>
              </>
            )}
          </>
        }
        title={`名單 ${players.length} / ${MAX_PLAYERS}`}
      >
        {players.length === 0 ? (
          <p className="text-muted">還沒有人，先從上面匯入。</p>
        ) : null}
        <ul className="flex flex-col divide-y divide-separator">
          {players.map((player) => (
            <PlayerRow
              invite={invites?.get(player.id) ?? null}
              key={player.id}
              onPinChanged={() =>
                invites === null ? Promise.resolve() : load()
              }
              player={player}
            />
          ))}
        </ul>
      </Section>
    </>
  );
}

function PlayerRow({
  invite,
  onPinChanged,
  player,
}: {
  invite: Invite | null;
  onPinChanged: () => Promise<void>;
  player: Player;
}) {
  const { data, key } = useAdminPage();
  const { event, rounds } = data;
  const resetPin = useMutation(api.admin.players.resetPin);
  const remove = useMutation(api.admin.players.remove);
  const { isBusy, run } = useRun();
  const [isRenaming, setIsRenaming] = useState(false);
  const shown = player.displayName ?? player.name;
  const isDraft = event.status === "draft";
  const guessed = rounds.filter(({ guessedBy }) =>
    guessedBy.includes(player.id)
  ).length;

  return (
    <li className="flex flex-col gap-2 py-3 first:pt-0">
      <div className="flex flex-wrap items-center gap-3">
        <PersonAvatar name={shown} url={player.avatarUrl} />
        <div className="min-w-32 flex-1">
          <p className="font-medium">{player.name}</p>
          {shown === player.name ? null : (
            <p className="text-sm text-muted">顯示為「{shown}」</p>
          )}
        </div>
        {isDraft ? null : (
          <Chip size="sm" variant="soft">
            猜過 {guessed} 輪
          </Chip>
        )}
        {invite ? (
          <span className="font-mono tabular-nums">{invite.pin}</span>
        ) : null}
        <div className="flex flex-wrap gap-1">
          {invite ? (
            <Button
              onPress={() =>
                copy(inviteText(event.name, invite), `${player.name} 的文案`)
              }
              size="sm"
              variant="secondary"
            >
              複製文案
            </Button>
          ) : null}
          {isDraft || event.status === "active" ? (
            <Button
              onPress={() => setIsRenaming(true)}
              size="sm"
              variant="ghost"
            >
              改名
            </Button>
          ) : null}
          <Confirm
            action="重設密碼"
            onConfirm={() =>
              run(async () => {
                await resetPin({ ...key, playerId: player.id });
                await onPinChanged();
              }, `${player.name} 有新密碼了`)
            }
            title={`重設 ${player.name} 的密碼？`}
            trigger={
              <Button isPending={isBusy} size="sm" variant="ghost">
                重設密碼
              </Button>
            }
          >
            會產生新的 4 碼密碼，並登出這個人的所有裝置。連結不變。
          </Confirm>
          {isDraft ? (
            <Confirm
              action="刪除"
              isDanger
              onConfirm={() =>
                run(
                  () => remove({ ...key, playerId: player.id }),
                  `已刪除 ${player.name}`
                )
              }
              title={`刪除 ${player.name}？`}
              trigger={
                <Button size="sm" variant="ghost">
                  刪除
                </Button>
              }
            >
              守護這個人的小天使會變成還沒配對。
            </Confirm>
          ) : null}
        </div>
      </div>
      {isDraft ? null : <LeftSwitches player={player} />}
      {isRenaming ? (
        <RenameForm onClose={() => setIsRenaming(false)} player={player} />
      ) : null}
    </li>
  );
}

/** SPEC section 6. The second switch exists only while the first is on. */
function LeftSwitches({ player }: { player: Player }) {
  const { data, key } = useAdminPage();
  const setLeft = useMutation(api.admin.players.setLeft);
  const { isBusy, run } = useRun();
  const isActive = data.event.status === "active";

  function change(hasLeft: boolean, countsInScore: boolean) {
    void run(() =>
      setLeft({ ...key, countsInScore, hasLeft, playerId: player.id })
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <Toggle
        isDisabled={
          isBusy || (!isActive && player.hasLeft && !player.countsInScore)
        }
        isSelected={player.hasLeft}
        label="已離開"
        onChange={(hasLeft) => change(hasLeft, true)}
      />
      {player.hasLeft ? (
        <>
          <Toggle
            isDisabled={isBusy || !isActive}
            isSelected={player.countsInScore}
            label="納入計分"
            onChange={(countsInScore) => change(true, countsInScore)}
          />
          <p className="text-sm text-muted">
            {player.countsInScore
              ? `關掉的話，有 ${player.relatedGuesses ?? 0} 筆猜測會不計分`
              : `有 ${player.relatedGuesses ?? 0} 筆猜測不計分`}
          </p>
        </>
      ) : null}
    </div>
  );
}

function Toggle({
  isDisabled,
  isSelected,
  label,
  onChange,
}: {
  isDisabled: boolean;
  isSelected: boolean;
  label: string;
  onChange: (isSelected: boolean) => void;
}) {
  return (
    <Switch
      isDisabled={isDisabled}
      isSelected={isSelected}
      onChange={onChange}
      size="sm"
    >
      <Switch.Content>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        <Label>{label}</Label>
      </Switch.Content>
    </Switch>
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
  const { isBusy, run } = useRun();
  const [name, setName] = useState(player.name);
  return (
    <FormModal
      isBusy={isBusy}
      isOpen
      isReady={parseName(name) !== null}
      onClose={onClose}
      onSave={() => run(() => rename({ ...key, name, playerId: player.id }))}
      title="改真實姓名"
    >
      <TextInput
        hint="改名後，用活動連結登入時要輸入新的名字"
        label="真實姓名"
        max={TEXT_MAX.name}
        onChange={setName}
        value={name}
      />
    </FormModal>
  );
}

async function copy(text: string, what: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`已複製${what}`);
  } catch {
    toast.danger("瀏覽器不允許複製，請手動選取");
  }
}
