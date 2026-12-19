import { useQuery } from "convex/react";
import { Link, useParams } from "react-router";

import { api } from "../../../convex/_generated/api";
import { Frame } from "../../components/frame";
import { Loading } from "../../components/layout";
import { Photo } from "../../components/photo";
import { TopBar } from "../../components/top-bar";
import NotFound from "../not-found";

/** One set of the library, with every card in full. Anyone may read it. */
export default function CardSet() {
  const { setId = "" } = useParams();
  const set = useQuery(api.library.cards, { setId });
  if (set === undefined) {
    return <Loading />;
  }
  if (set === null) {
    return <NotFound />;
  }
  return (
    <>
      <TopBar
        title={
          <span className="flex items-center gap-2">
            <Link
              aria-label="首頁"
              className="shrink-0 px-2 py-1 whitespace-nowrap text-primary"
              to="/"
            >
              {"<-"}
            </Link>
            {set.name}
          </span>
        }
      />
      <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
        <p className="whitespace-pre-line text-muted-foreground">
          {set.description
            ? `${set.description}\n共 ${set.cards.length} 張任務卡`
            : `共 ${set.cards.length} 張任務卡`}
        </p>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {set.cards.map(({ body, id, imageUrl, title }) => (
            <li className="relative flex flex-col gap-2 bg-card p-5" key={id}>
              <Frame />
              <h2 className="text-lg font-bold wrap-anywhere">{title}</h2>
              {body ? (
                <p className="wrap-anywhere whitespace-pre-line">{body}</p>
              ) : null}
              {imageUrl ? (
                <Photo alt={`「${title}」的配圖`} url={imageUrl} />
              ) : null}
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
