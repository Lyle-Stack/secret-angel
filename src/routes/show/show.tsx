import { useQuery } from "convex/react";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Loading, Notice } from "../../components/layout";
import { ResultsView } from "./results-view";
import { RevealView } from "./reveal-view";

/**
 * What an event has made public, whichever state it is in. Phones download it
 * only once there is something to see.
 */
export default function Show({
  eventId,
  meId,
  token,
}: {
  eventId: Id<"events">;
  meId: Id<"players">;
  token: string;
}) {
  const data = useQuery(api.reveal.view, { eventId, token });
  if (data === undefined) {
    return <Loading />;
  }
  if (data.results) {
    return <ResultsView results={data.results} />;
  }
  return data.reveal ? (
    <RevealView meId={meId} reveal={data.reveal} />
  ) : (
    <Notice title="還沒開始揭曉" />
  );
}
