import { Link } from "react-router";

import type { LibraryTask } from "../../../shared/library";
import { AsciiBackground } from "../../components/ascii/ascii-background";
import { Frame } from "../../components/frame";
import { Loading, Nothing, Section } from "../../components/layout";
import { SourceLink } from "../../components/source-link";
import { TaskTags, useTaskFilter } from "../../components/task-filter";
import { buttonVariants } from "../../components/ui/button";
import { useLibrary } from "../../lib/library";

/**
 * The front page, for whoever comes without a link: where to go, and the
 * library of tasks, which anyone may read.
 */
export default function Board() {
  const tasks = useLibrary();
  return (
    <main className="flex min-h-dvh flex-col">
      <div className="relative isolate flex justify-center px-4 pt-12 pb-6">
        <AsciiBackground
          className="absolute inset-0 -z-10 text-primary/35"
          fontSize={16}
          fps={12}
          speed={0.4}
          variant="topography"
        />
        <SourceLink className="absolute top-1.5 right-2 bg-background" />
        <div className="flex w-full max-w-md flex-col gap-2">
          <div className="relative flex flex-col gap-4 bg-card p-6">
            <Frame className="text-primary" />
            <h1 className="text-xl font-bold">神秘小天使</h1>
            <p className="text-muted-foreground">請使用主辦人給你的連結</p>
          </div>
          <div className="flex justify-end">
            <Link
              className={buttonVariants({
                className: "bg-background",
                variant: "ghost",
              })}
              to="/admin"
            >
              以管理員登入
            </Link>
          </div>
        </div>
      </div>
      <div className="mx-auto w-full max-w-5xl p-4">
        {tasks === undefined ? (
          <Loading />
        ) : (
          <Library tasks={tasks ?? []} isBroken={tasks === null} />
        )}
      </div>
    </main>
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
        小天使可以偷偷為小主人做的事。辦活動時，主辦人可以在後台把這些任務加進活動。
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
        // Not the table of the back office: that one can be dragged, which
        // is a lot to download for a list to read.
        <ul className="border-t border-border">
          {shown.map((task) => (
            <li className="border-b border-border" key={task.title}>
              <Task task={task} />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/** The title and the tags. What to do opens below them, where there is any. */
function Task({ task: { body, tags, title } }: { task: LibraryTask }) {
  const head = (
    <span className="flex min-w-0 grow flex-wrap items-baseline justify-between gap-x-4">
      <span className="font-medium wrap-anywhere">{title}</span>
      <TaskTags tags={tags} />
    </span>
  );
  return body === "" ? (
    <div className="flex gap-2 px-2 py-3">
      <span aria-hidden className="whitespace-pre text-muted-foreground">
        {"   "}
      </span>
      {head}
    </div>
  ) : (
    <details className="group">
      <summary className="flex cursor-pointer list-none gap-2 px-2 py-3 outline-none hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-primary group-open:hidden">
          [+]
        </span>
        <span aria-hidden className="hidden text-primary group-open:inline">
          [-]
        </span>
        {head}
      </summary>
      <p className="px-2 pb-3 text-sm wrap-anywhere whitespace-pre-line text-muted-foreground">
        {body}
      </p>
    </details>
  );
}
