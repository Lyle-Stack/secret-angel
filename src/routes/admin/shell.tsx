import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { Link, Outlet, useOutletContext, useParams } from "react-router";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Loading } from "../../components/layout";
import { PageTabs } from "../../components/nav";
import { TopBar } from "../../components/top-bar";
import { Button, buttonVariants } from "../../components/ui/button";
import { usePlayerSession } from "../../lib/sessions";
import { EventForm } from "./event-form";
import { EventStatus } from "./event-status";

export type EventData = FunctionReturnType<typeof api.admin.events.get>;
export type Answers = NonNullable<EventData["answers"]>;

export interface AdminPage {
  data: EventData;
  /** Goes into every call about this event. */
  key: { eventId: Id<"events">; token: string };
}

export function useAdminPage(): AdminPage {
  return useOutletContext<AdminPage>();
}

/** Asks for what the organizer, who plays too, may not want to know. */
export function AnswersButton({
  isShown,
  onChange,
}: {
  isShown: boolean;
  onChange: (isShown: boolean) => void;
}) {
  return (
    <Button
      onClick={() => onChange(!isShown)}
      size="sm"
      variant={isShown ? "secondary" : "outline"}
    >
      {isShown ? "隱藏答案" : "顯示答案（會暴雷）"}
    </Button>
  );
}

/**
 * Who guards whom, once asked for. `null` until then: the organizer plays too.
 * Each page forgets the wish when it is left, so the answers start out hidden.
 */
export function useAnswers() {
  const { key } = useAdminPage();
  const [isShown, setIsShown] = useState(false);
  const data = useQuery(
    api.admin.events.get,
    isShown ? { ...key, showAnswers: true } : "skip"
  );
  return {
    answers: isShown ? (data?.answers ?? null) : null,
    isLoading: isShown && data === undefined,
    toggle: <AnswersButton isShown={isShown} onChange={setIsShown} />,
  };
}

export function EventArea({ token }: { token: string }) {
  const { eventId = "" } = useParams();
  const key = { eventId: eventId as Id<"events">, token };
  const data = useQuery(api.admin.events.get, { ...key, showAnswers: false });
  const update = useMutation(api.admin.events.update);
  const [isEditing, setIsEditing] = useState(false);

  const isPlaying = usePlayerSession(data?.event.code ?? "") !== null;

  if (data === undefined) {
    return <Loading />;
  }
  const { event } = data;
  const base = `/admin/${eventId}`;
  return (
    <>
      <TopBar
        title={
          <span className="flex items-center gap-2">
            <Link
              aria-label="活動總覽"
              className="shrink-0 px-2 py-1 whitespace-nowrap text-primary"
              to="/admin"
            >
              {"<-"}
            </Link>
            <span className="flex flex-col sm:flex-row sm:items-center sm:gap-3">
              {event.name}
              <EventStatus event={event} />
            </span>
          </span>
        }
      >
        {isPlaying ? (
          <Link
            className={buttonVariants({ size: "sm", variant: "ghost" })}
            to={`/e/${event.code}`}
          >
            遊戲
          </Link>
        ) : null}
        {event.status === "finished" ? null : (
          <Button onClick={() => setIsEditing(true)} size="sm" variant="ghost">
            編輯
          </Button>
        )}
      </TopBar>
      <main className="mx-auto max-w-5xl p-4">
        <PageTabs
          label="活動頁面"
          pages={[
            { text: "名單", to: `${base}/players` },
            { text: "任務卡", to: `${base}/missions` },
            { text: "配對", to: `${base}/pairing` },
            { text: "輪次", to: `${base}/rounds` },
            { text: "內容審查", to: `${base}/content` },
            { text: "揭曉", to: `${base}/reveal` },
          ]}
        >
          <Outlet context={{ data, key } satisfies AdminPage} />
        </PageTabs>
      </main>
      {isEditing ? (
        <EventForm
          initial={event}
          onClose={() => setIsEditing(false)}
          onSave={({ description, name }) =>
            update({ ...key, description, name })
          }
          title="編輯活動"
        />
      ) : null}
    </>
  );
}
