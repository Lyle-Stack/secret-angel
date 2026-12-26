import { useQueries } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router";

import { api } from "../../../convex/_generated/api";
import type { LibraryTask } from "../../../shared/library";
import { AsciiBackground } from "../../components/ascii/ascii-background";
import { Frame } from "../../components/frame";
import { Loading, Nothing, Section } from "../../components/layout";
import { LogoutButton } from "../../components/logout-button";
import { SourceLink } from "../../components/source-link";
import {
  TaskPicture,
  TaskTags,
  useTaskFilter,
} from "../../components/task-filter";
import { Button, buttonVariants } from "../../components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogTitle,
} from "../../components/ui/dialog";
import { useLibrary } from "../../lib/library";
import {
  storePlayer,
  useAdminToken,
  usePlayerEvents,
} from "../../lib/sessions";
import { LoginForm } from "../player/login";
import type { FrontState } from "../player/login";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * The front page, for whoever comes without a link: the login, or the way
 * back in, and the library of tasks, which anyone may read.
 */
export default function Board() {
  const tasks = useLibrary();
  return (
    <main className="relative isolate flex min-h-dvh flex-col gap-4 px-4 pt-12 pb-4">
      {/* As large as the window, and still: the page grows with the library,
          and with it a background of the page's size would be drawn anew. */}
      <AsciiBackground
        className="fixed inset-0 -z-10 text-primary/35"
        fontSize={16}
        fps={12}
        speed={0.4}
        variant="topography"
      />
      <SourceLink className="absolute top-1.5 right-2 bg-background" />
      <Entrance />
      <div className="mx-auto w-full max-w-5xl">
        {tasks === undefined ? (
          <Loading />
        ) : (
          <Library tasks={tasks ?? []} isBroken={tasks === null} />
        )}
      </div>
    </main>
  );
}

const CORNER = buttonVariants({
  className: "bg-background",
  size: "sm",
  variant: "ghost",
});

/** The login; for who is signed in here already, what they can go into. */
function Entrance() {
  const { events, isLoading, isPlayer } = useMyEvents();
  const isAdmin = useAdminToken() !== null;
  const asked = useLocation().state as FrontState | null;
  const [isNaming, setIsNaming] = useState(asked?.isNaming ?? false);
  const isKnown = isAdmin || events.length > 0;
  const hasForm = isNaming || !(isKnown || isLoading);
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-2">
      <div className="relative flex flex-col gap-4 bg-card p-6">
        <Frame className="text-primary" />
        <h1 className="text-xl font-bold">神秘小天使</h1>
        {hasForm ? (
          <>
            <p className="text-muted-foreground">
              輸入你的姓名，和主辦人給你的 4 碼密碼
            </p>
            <LoginForm kind="front" />
          </>
        ) : (
          <p className="text-muted-foreground">
            {isKnown ? "這台裝置已經登入" : "載入中"}
          </p>
        )}
      </div>
      {events.map(({ code, name }) => (
        <Entry key={code} label="進入遊戲" name={name} to={`/e/${code}`} />
      ))}
      {isAdmin ? <Entry label="後台" name="管理活動" to="/admin" /> : null}
      <div className="flex flex-wrap justify-end">
        {hasForm || isLoading ? null : (
          <Button
            className="bg-background"
            onClick={() => setIsNaming(true)}
            size="sm"
            variant="ghost"
          >
            用別的名字登入
          </Button>
        )}
        {isAdmin ? null : (
          <Link className={CORNER} to="/admin">
            以管理員登入
          </Link>
        )}
        {/* Also for who sees the login here, but is still signed in: to a
            closed event, or as somebody else. */}
        {isAdmin || isPlayer ? (
          <LogoutButton className="bg-background" />
        ) : null}
      </div>
    </div>
  );
}

type Shown = FunctionReturnType<typeof api.auth.lookup>;

/**
 * The events that this browser is signed in to, by the name that their own
 * links show. A closed one is left out: there is nothing to go into.
 */
function useMyEvents() {
  const asked = usePlayerEvents().join(" ");
  const queries = useMemo(
    () =>
      Object.fromEntries(
        asked
          .split(" ")
          .filter(Boolean)
          .map((code) => [
            code,
            { args: { code, kind: "event" }, query: api.auth.lookup },
          ])
      ),
    [asked]
  );
  const found = Object.entries(
    useQueries(queries) as Record<string, Shown | Error | undefined>
  );
  // A deleted event never comes back, so it is not asked about again. A
  // closed one may be opened again, and is kept.
  const gone = found.flatMap(([code, event]) => (event === null ? [code] : []));
  const deleted = gone.join(" ");
  useEffect(() => {
    for (const code of deleted.split(" ").filter(Boolean)) {
      storePlayer(code, null);
    }
  }, [deleted]);
  return {
    events: found.flatMap(([code, event]) =>
      event && !(event instanceof Error) && !event.isClosed
        ? [{ code, name: event.name }]
        : []
    ),
    isLoading: found.some(([, event]) => event === undefined),
    isPlayer: asked !== "",
  };
}

function Entry({
  label,
  name,
  to,
}: {
  label: string;
  name: string;
  to: string;
}) {
  return (
    <Link
      className={`relative flex items-center justify-between gap-3 bg-card px-6 py-4 hover:bg-accent ${FOCUS}`}
      to={to}
    >
      <Frame />
      <span className="flex min-w-0 flex-col">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="font-medium wrap-anywhere">{name}</span>
      </span>
      <span aria-hidden className="shrink-0 text-primary">
        {"->"}
      </span>
    </Link>
  );
}

function Library({
  isBroken,
  tasks,
}: {
  isBroken: boolean;
  tasks: readonly LibraryTask[];
}) {
  const { controls, isNarrowed, shown } = useTaskFilter(tasks);
  // The one that was opened stays while its dialog fades out.
  const [opened, setOpened] = useState<LibraryTask | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  if (isBroken || tasks.length === 0) {
    return (
      <Section title="任務庫">
        <Nothing title={isBroken ? "任務庫暫時無法顯示" : "任務庫還是空的"} />
      </Section>
    );
  }
  return (
    <Section title={`任務庫 ${tasks.length} 個`}>
      <p className="text-sm text-muted-foreground">
        小天使可以邀請小主人一起做的事，任務裡的「夥伴」就是你的小主人。辦活動時，主辦人可以在後台把這些任務加進活動。
      </p>
      <p className="text-sm">
        小提醒：邀約時別說這是任務，平常也多約幾位別人，比較不會被猜到你是小天使。
      </p>
      {controls}
      {isNarrowed ? (
        <p aria-live="polite" className="text-sm text-muted-foreground">
          符合 {shown.length} 個
        </p>
      ) : null}
      {shown.length === 0 ? (
        <Nothing title="沒有符合的任務" />
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {shown.map((task) => (
            // Cards of one row are as tall as the tallest.
            <li className="flex" key={task.title}>
              <Task
                onOpen={() => {
                  setOpened(task);
                  setIsOpen(true);
                }}
                task={task}
              />
            </li>
          ))}
        </ul>
      )}
      <Dialog onOpenChange={setIsOpen} open={isOpen}>
        {opened ? <Opened key={opened.title} task={opened} /> : null}
      </Dialog>
    </Section>
  );
}

/** All of the title and the tags, and the start of what to do. */
function Task({
  onOpen,
  task: { body, image, tags, title },
}: {
  onOpen: () => void;
  task: LibraryTask;
}) {
  return (
    <button
      className={`flex min-h-24 w-full cursor-pointer items-stretch bg-secondary text-left hover:bg-accent ${FOCUS}`}
      onClick={onOpen}
      type="button"
    >
      <TaskPicture className="w-24 md:w-32" image={image} />
      <span className="flex min-w-0 flex-col gap-0.5 px-2.5 py-2">
        <span className="font-medium wrap-anywhere">{title}</span>
        <TaskTags tags={tags} />
        <span className="line-clamp-2 text-sm wrap-anywhere text-muted-foreground">
          {body}
        </span>
      </span>
    </button>
  );
}

function Opened({ task: { body, image, tags, title } }: { task: LibraryTask }) {
  const [isBroken, setIsBroken] = useState(false);
  return (
    <DialogContent>
      <DialogTitle>{title}</DialogTitle>
      <TaskTags tags={tags} />
      <DialogBody className="flex flex-col gap-3">
        {image === null || isBroken ? null : (
          // Its place is there before it is, so nothing moves when it comes.
          // All of it shows, whatever its shape, and at once: the card has
          // shown it already, so it does not come in characters first.
          <img
            alt={`「${title}」的配圖`}
            className="aspect-4/3 w-full shrink-0 bg-field object-contain"
            onError={() => setIsBroken(true)}
            src={image}
          />
        )}
        <p className="wrap-anywhere whitespace-pre-line">{body}</p>
      </DialogBody>
    </DialogContent>
  );
}
