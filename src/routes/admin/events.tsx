import { ListView } from "@heroui-pro/react";
import { Button } from "@heroui/react";
import { useMutation } from "convex/react";
import { useState } from "react";
import { useNavigate } from "react-router";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { MAX_PLAYERS, TEXT_MAX } from "../../../shared/limits";
import { FormModal } from "../../components/form-modal";
import { Nothing, Section } from "../../components/layout";
import { RowMenu } from "../../components/row-menu";
import { TextInput } from "../../components/text-input";
import { useRun } from "../../lib/use-run";
import { EventForm } from "./event-form";
import { EventStatus } from "./event-status";
import { useOverview } from "./overview";
import type { Overview } from "./overview";

type Event = Overview["data"]["events"][number];

/** Screen 2. */
export function EventsPage() {
  const { data, token } = useOverview();
  const create = useMutation(api.admin.events.create);
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);
  const [removedId, setRemovedId] = useState<Id<"events"> | null>(null);
  const isSuper = data.admin.role === "super";
  const removed = data.events.find(({ id }) => id === removedId);

  return (
    <Section
      actions={
        isSuper ? (
          <Button onPress={() => setIsCreating(true)} size="sm">
            建立活動
          </Button>
        ) : null
      }
      title={`活動 ${data.events.length} 場`}
    >
      <ListView
        aria-label="活動"
        items={data.events}
        renderEmptyState={() => <Nothing title="還沒有活動" />}
        selectionMode="none"
      >
        {(event) => (
          <ListView.Item
            href={`/admin/${event.id}/players`}
            id={event.id}
            textValue={event.name}
          >
            <ListView.ItemContent>
              <div className="min-w-0">
                <ListView.Title>{event.name}</ListView.Title>
                <ListView.Description>{detailsOf(event)}</ListView.Description>
              </div>
            </ListView.ItemContent>
            <ListView.ItemAction className="flex items-center gap-2">
              <EventStatus event={event} />
              {isSuper ? (
                <RowMenu
                  items={[{ id: "remove", isDanger: true, text: "刪除活動" }]}
                  label={`「${event.name}」的操作`}
                  onAction={() => setRemovedId(event.id)}
                />
              ) : null}
            </ListView.ItemAction>
          </ListView.Item>
        )}
      </ListView>
      {isCreating ? (
        <EventForm
          initial={{ description: "", name: "" }}
          onClose={() => setIsCreating(false)}
          onSave={async (details) => {
            const id = await create({ ...details, token });
            void navigate(`/admin/${id}/players`);
          }}
          title="建立活動"
        />
      ) : null}
      {removed ? (
        <RemoveForm event={removed} onClose={() => setRemovedId(null)} />
      ) : null}
    </Section>
  );
}

function detailsOf({ admins, players, rounds }: Event): string {
  const size = `${players} / ${MAX_PLAYERS} 人，${rounds} 輪`;
  return admins.length > 0 ? `${size}，負責人：${admins.join("、")}` : size;
}

/** The name is typed in full, so that it is never the wrong one of two. */
function RemoveForm({ event, onClose }: { event: Event; onClose: () => void }) {
  const { token } = useOverview();
  const remove = useMutation(api.admin.events.remove);
  const { errors, isBusy, run } = useRun({ "name-mismatch": "name" });
  const [name, setName] = useState("");
  return (
    <FormModal
      action="永久刪除"
      errors={errors}
      isBusy={isBusy}
      isDanger
      onClose={onClose}
      onSave={() =>
        run(
          () => remove({ eventId: event.id, name, token }),
          `已刪除「${event.name}」`
        )
      }
      title={`刪除「${event.name}」？`}
    >
      <p>
        名單、配對、任務、猜測、心得和所有照片都會刪除，無法復原。如果只是不想再讓組員看到，活動結束後用「關閉活動」就好。
      </p>
      <TextInput
        check={(text) => (text.trim() === event.name ? null : "和活動名稱不同")}
        isRequired
        label="輸入活動名稱確認"
        max={TEXT_MAX.eventName}
        name="name"
        onChange={setName}
        placeholder={event.name}
        value={name}
      />
    </FormModal>
  );
}
