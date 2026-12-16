import { useQuery } from "convex/react";
import { useParams } from "react-router";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { SessionBoundary } from "../../components/boundary";
import { CenteredCard, Loading } from "../../components/layout";
import { storeAdmin, useAdminToken } from "../../lib/sessions";
import { useWakeLock } from "../../lib/wake-lock";
import { AdminLogin } from "../admin/login";
import { ResultsView } from "./results-view";
import { RevealView } from "./reveal-view";

/** `/stage/<event>`: for the projector, with nothing to press. */
export default function Projector() {
  const { eventId = "" } = useParams();
  const token = useAdminToken();
  return token === null ? (
    <AdminLogin />
  ) : (
    <SessionBoundary key={token} onSignedOut={() => storeAdmin(null)}>
      <Screen eventId={eventId as Id<"events">} token={token} />
    </SessionBoundary>
  );
}

function Screen({ eventId, token }: { eventId: Id<"events">; token: string }) {
  useWakeLock();
  const data = useQuery(api.reveal.view, { eventId, token });
  if (data === undefined) {
    return <Loading />;
  }
  const { event, results, reveal } = data;
  if (results) {
    return (
      <main
        data-projector
        className="mx-auto flex max-w-6xl flex-col gap-4 p-6"
      >
        <h1 className="text-center text-2xl font-bold text-primary">
          {event.name}
        </h1>
        <ResultsView results={results} />
      </main>
    );
  }
  return reveal ? (
    <main data-projector className="flex min-h-dvh flex-col gap-3 p-5 lg:h-dvh">
      <h1 className="text-center text-2xl font-bold text-primary">
        {event.name}
      </h1>
      <RevealView isProjected reveal={reveal} />
    </main>
  ) : (
    <CenteredCard description="等待主辦人開始揭曉" title={event.name} />
  );
}
