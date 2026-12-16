import {
  Checkbox,
  CheckboxGroup,
  Description,
  Label,
  Link,
} from "@heroui/react";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { FormModal } from "../../components/form-modal";
import { useRun } from "../../lib/use-run";
import { useOverview } from "./overview";
import type { Overview } from "./overview";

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
  return accounts === undefined ? null : (
    <Choice
      event={event}
      helpers={accounts.filter(({ role }) => role === "event")}
      onClose={onClose}
    />
  );
}

function Choice({
  event,
  helpers,
  onClose,
}: {
  event: Event;
  helpers: readonly Account[];
  onClose: () => void;
}) {
  const { token } = useOverview();
  const setOfEvent = useMutation(api.admin.accounts.setOfEvent);
  const { isBusy, run } = useRun();
  const [adminIds, setAdminIds] = useState(() =>
    helpers
      .filter(({ eventIds }) => eventIds.includes(event.id))
      .map(({ id }) => id)
  );
  return (
    <FormModal
      isBusy={isBusy}
      onClose={onClose}
      onSave={() =>
        run(() => setOfEvent({ adminIds, eventId: event.id, token }), "已儲存")
      }
      title={`「${event.name}」的管理員`}
    >
      {helpers.length === 0 ? (
        <p>
          還沒有活動管理員。先到
          <Link href="/admin/accounts">管理員</Link>
          頁新增，再回來指派。
        </p>
      ) : (
        <CheckboxGroup
          onChange={(next) => setAdminIds(next as Id<"admins">[])}
          value={adminIds}
        >
          <Label>活動管理員</Label>
          <Description>
            看得到這場活動的全部內容，包含答案。最高管理員不用指派
          </Description>
          {helpers.map(({ id, isDisabled, name }) => (
            <Checkbox key={id} value={id}>
              <Checkbox.Content>
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                {isDisabled ? `${name}（已停用）` : name}
              </Checkbox.Content>
            </Checkbox>
          ))}
        </CheckboxGroup>
      )}
    </FormModal>
  );
}
