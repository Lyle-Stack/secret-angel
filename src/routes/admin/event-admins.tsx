import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import { CheckList } from "../../components/check-list";
import { FormModal } from "../../components/form-modal";
import { useRun } from "../../lib/use-run";
import { useOverview } from "./overview";
import type { Overview } from "./overview";
import type { EventData } from "./shell";

type Event = Overview["data"]["events"][number];
type Account = FunctionReturnType<typeof api.admin.accounts.list>[number];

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
  return accounts === undefined || data === undefined ? null : (
    <Choice
      event={event}
      helpers={accounts.filter(({ role }) => role === "event")}
      onClose={onClose}
      players={data.players}
    />
  );
}

function Choice({
  event,
  helpers,
  onClose,
  players,
}: {
  event: Event;
  helpers: readonly Account[];
  onClose: () => void;
  players: EventData["players"];
}) {
  const { token } = useOverview();
  const setOfEvent = useMutation(api.admin.accounts.setOfEvent);
  const { isBusy, run } = useRun();
  const [adminIds, setAdminIds] = useState(() =>
    helpers
      .filter(({ eventIds }) => eventIds.includes(event.id))
      .map(({ id }) => id)
  );
  const [playerIds, setPlayerIds] = useState(() =>
    players.filter((p) => p.isOrganizer).map(({ id }) => id)
  );
  return (
    <FormModal
      isBusy={isBusy}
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
      {players.length === 0 ? (
        <p>還沒有名單。匯入名單後，可以直接選裡面的人。</p>
      ) : (
        <CheckList
          choices={players.map(({ id, name }) => ({ id, text: name }))}
          hint="用自己的組員連結登入，畫面上方會多一個「管理」按鈕，不用另外的帳號"
          label="名單上的人"
          onChange={setPlayerIds}
          value={playerIds}
        />
      )}
      {helpers.length === 0 ? null : (
        <CheckList
          choices={helpers.map(({ id, isDisabled, name }) => ({
            id,
            text: isDisabled ? `${name}（已停用）` : name,
          }))}
          hint="給不在名單上的人，用後台帳號登入"
          label="另外的帳號"
          onChange={setAdminIds}
          value={adminIds}
        />
      )}
    </FormModal>
  );
}
