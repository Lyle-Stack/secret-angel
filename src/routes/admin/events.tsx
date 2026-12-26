import { useMutation } from "convex/react";
import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { MAX_LISTED_EVENTS, TEXT_MAX } from "../../../shared/limits";
import { FormModal } from "../../components/form-modal";
import { Nothing, Notice, Section } from "../../components/layout";
import { ListTable } from "../../components/list-table";
import type { Column } from "../../components/list-table";
import { RowMenu } from "../../components/row-menu";
import { TextInput } from "../../components/text-input";
import { Button } from "../../components/ui/button";
import { useRun } from "../../lib/use-run";
import { EventAdmins } from "./event-admins";
import { EventForm } from "./event-form";
import { EventStatus } from "./event-status";
import { useOverview } from "./overview";
import type { Overview } from "./overview";

type Event = Overview["data"]["events"][number];

function pageOf({ id }: { id: Event["id"] }): string {
  return `/admin/${id}/players`;
}

/** What the list is told by who came from the game: the event they play. */
export interface FromGame {
  eventId: Id<"events">;
}

/**
 * Screen 2. Goes on by itself to the event that was being played, and to the
 * only one that an event admin has: a list of one is no choice. The super
 * admin always gets the list, as that is where events are made.
 */
export function EventsPage() {
  const { data, token } = useOverview();
  const create = useMutation(api.admin.events.create);
  const navigate = useNavigate();
  const played = useLocation().state as FromGame | null;
  const [isCreating, setIsCreating] = useState(false);
  const [asked, setAsked] = useState<{
    id: Id<"events">;
    what: "admins" | "remove";
  } | null>(null);
  const isSuper = data.admin.role === "super";
  const chosen = data.events.find(({ id }) => id === asked?.id);
  const only = isSuper || data.events.length > 1 ? undefined : data.events[0];
  const goTo = data.events.find(({ id }) => id === played?.eventId) ?? only;

  if (goTo) {
    return <Navigate replace to={pageOf(goTo)} />;
  }

  const columns: Column<Event>[] = [
    {
      cell: (event) => (
        <>
          <Link
            className="block w-fit font-medium outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            to={pageOf(event)}
          >
            {event.name}
          </Link>
          <EventStatus event={event} />
        </>
      ),
      grows: true,
      header: "活動",
      id: "name",
      isRowHeader: true,
    },
    {
      cell: ({ players, rounds }) => (
        <>
          {players} 人
          <br />
          {rounds} 輪
        </>
      ),
      header: "規模",
      id: "size",
    },
    {
      cell: ({ admins }) => admins.join("、") || "沒有指派",
      grows: true,
      header: "活動管理員",
      id: "admins",
    },
    ...(isSuper
      ? ([
          {
            align: "end",
            cell: ({ id, name }) => (
              <RowMenu
                items={[
                  { id: "admins", text: "指派管理員" },
                  { id: "remove", isDanger: true, text: "刪除活動" },
                ]}
                label={`「${name}」的操作`}
                onAction={(what) => setAsked({ id, what })}
              />
            ),
            header: "操作",
            id: "actions",
            isHeaderHidden: true,
          },
        ] satisfies Column<Event>[])
      : []),
  ];

  return (
    <Section
      actions={
        isSuper ? (
          <Button onClick={() => setIsCreating(true)} size="sm">
            建立活動
          </Button>
        ) : null
      }
      title={`活動 ${data.events.length} 場`}
    >
      <ListTable
        columns={columns}
        empty={<Nothing title="還沒有活動" />}
        hrefOf={pageOf}
        label="活動"
        nameOf={({ name }) => name}
        rows={data.events}
      />
      {data.events.length >= MAX_LISTED_EVENTS ? (
        <Notice title={`只列出最新的 ${MAX_LISTED_EVENTS} 場活動`}>
          更早的活動沒有列出來。刪除不需要的活動，它們就會出現。
        </Notice>
      ) : null}
      {isCreating ? (
        <EventForm
          initial={{ description: "", name: "" }}
          onClose={() => setIsCreating(false)}
          onSave={async (details) => {
            const id = await create({ ...details, token });
            void navigate(pageOf({ id }));
          }}
          title="建立活動"
        />
      ) : null}
      {chosen && asked?.what === "remove" ? (
        <RemoveForm event={chosen} onClose={() => setAsked(null)} />
      ) : null}
      {chosen && asked?.what === "admins" ? (
        <EventAdmins event={chosen} onClose={() => setAsked(null)} />
      ) : null}
    </Section>
  );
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
