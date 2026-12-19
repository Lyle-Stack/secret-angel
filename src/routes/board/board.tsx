import { useQuery } from "convex/react";
import { Link } from "react-router";

import { api } from "../../../convex/_generated/api";
import { AsciiBackground } from "../../components/ascii/ascii-background";
import { Frame } from "../../components/frame";
import { Loading, Nothing, Section } from "../../components/layout";
import { SourceLink } from "../../components/source-link";
import { buttonVariants } from "../../components/ui/button";

/**
 * The front page, for whoever comes without a link: where to go, and the
 * library of cards, which anyone may read.
 */
export default function Board() {
  const sets = useQuery(api.library.sets, {});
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
        {sets === undefined ? (
          <Loading />
        ) : (
          <Section title={`任務卡庫 ${sets.length} 組`}>
            <p className="text-sm text-muted-foreground">
              主辦人分享出來的任務卡。辦活動時，可以在後台把整組或其中幾張加進活動。
            </p>
            {sets.length === 0 ? (
              <Nothing title="還沒有人分享任務卡" />
            ) : (
              // Not the table of the back office: that one can be dragged,
              // which is a lot to download for a list of links.
              <ul className="border-t border-border">
                {sets.map(({ cards, description, id, name }) => (
                  <li className="border-b border-border" key={id}>
                    <Link
                      className="flex items-baseline justify-between gap-4 px-2 py-3 outline-none hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                      to={`/cards/${id}`}
                    >
                      <span className="min-w-0">
                        <span className="font-medium wrap-anywhere text-primary">
                          {name}
                        </span>
                        {description ? (
                          <span className="line-clamp-2 block text-sm whitespace-pre-line text-muted-foreground">
                            {description}
                          </span>
                        ) : null}
                      </span>
                      <span className="shrink-0 whitespace-nowrap">
                        {cards} 張
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}
      </div>
    </main>
  );
}
