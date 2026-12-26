import { useMutation, useQuery } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { CheckList } from "../../components/check-list";
import { FormModal } from "../../components/form-modal";
import { Loading } from "../../components/layout";
import { useRun } from "../../lib/use-run";
import { useOverview } from "./overview";
import type { Overview } from "./overview";

type Event = Overview["data"]["events"][number];

/** Who manages one event, besides the super admins. */
export function EventAdmins({
  event,
  onClose,
}: {
  event: Event;
  onClose: () => void;
}) {
  const { token } = useOverview();
  const accounts = useQuery(api.admin.accounts.list, { token });
  const data = useQuery(api.admin.events.get, {
    eventId: event.id,
    showAnswers: false,
    token,
  });
  const setOfEvent = useMutation(api.admin.accounts.setOfEvent);
  const { isBusy, run } = useRun();
  // `null`: not touched, so what is saved is what shows.
  const [chosenAdmins, setChosenAdmins] = useState<Id<"admins">[] | null>(null);
  const [chosenPlayers, setChosenPlayers] = useState<Id<"players">[] | null>(
    null
  );

  const isLoading = accounts === undefined || data === undefined;
  const helpers = (accounts ?? []).filter(({ role }) => role === "event");
  const players = data?.players ?? [];
  // Who was deleted in the meantime is not sent.
  const adminIds = helpers
    .filter(({ eventIds, id }) =>
      chosenAdmins ? chosenAdmins.includes(id) : eventIds.includes(event.id)
    )
    .map(({ id }) => id);
  const playerIds = players
    .filter(({ id, isOrganizer }) =>
      chosenPlayers ? chosenPlayers.includes(id) : isOrganizer
    )
    .map(({ id }) => id);

  return (
    <FormModal
      isBusy={isBusy}
      isDisabled={isLoading}
      onClose={onClose}
      onSave={() =>
        run(
          () => setOfEvent({ adminIds, eventId: event.id, playerIds, token }),
          "已儲存"
        )
      }
      title={`「${event.name}」的管理員`}
    >
      <p>
        管理員看得到這場活動的全部內容，包含答案和所有人的密碼。最高管理員不用指派。
      </p>
      {isLoading ? <Loading /> : null}
      {!isLoading && players.length === 0 ? (
        <p>還沒有名單。匯入名單後，可以直接選裡面的人。</p>
      ) : null}
      {players.length > 0 ? (
        <CheckList
          choices={players.map(({ id, name }) => ({ id, text: name }))}
          hint="用自己的姓名和密碼就好。遊戲上方會多一個「管理」按鈕，也能從後台登入"
          label="名單上的人"
          onChange={setChosenPlayers}
          value={playerIds}
        />
      ) : null}
      {helpers.length > 0 ? (
        <CheckList
          choices={helpers.map(({ id, isDisabled, name }) => ({
            id,
            text: isDisabled ? `${name}（已停用）` : name,
          }))}
          hint="給不在名單上的人，從後台登入"
          label="另外的帳號"
          onChange={setChosenAdmins}
          value={adminIds}
        />
      ) : null}
    </FormModal>
  );
}
