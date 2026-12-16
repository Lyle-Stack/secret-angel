import { Button, Card } from "@heroui/react";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { api } from "../../../convex/_generated/api";
import { MAX_PLAYERS } from "../../../shared/limits";
import { Loading } from "../../components/layout";
import { LogoutButton } from "../../components/logout-button";
import { storeAdmin } from "../../lib/sessions";
import { EventForm } from "./event-form";
import { EventStatus } from "./event-status";

/** Screen 2. */
export function EventsPage({ token }: { token: string }) {
  const data = useQuery(api.admin.events.list, { token });
  const create = useMutation(api.admin.events.create);
  const endSession = useMutation(api.auth.logout);
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);

  if (data === undefined) {
    return <Loading />;
  }
  const { admin, events } = data;
  const isSuper = admin.role === "super";

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">活動總覽</h1>
          <p className="text-sm text-muted">
            {admin.name}（{isSuper ? "最高管理員" : "活動管理員"}）
          </p>
        </div>
        <div className="flex gap-2">
          {isSuper ? (
            <Button onPress={() => setIsCreating(true)} size="sm">
              建立活動
            </Button>
          ) : null}
          <LogoutButton
            onLogout={() => {
              void endSession({ token }).catch(() => null);
              storeAdmin(null);
            }}
          />
        </div>
      </header>
      <main className="flex flex-col gap-3">
        {events.length === 0 ? <p>還沒有活動。</p> : null}
        {events.map(({ id, name, players, rounds, status }) => (
          <Link
            className="rounded-3xl focus-visible:outline-2"
            key={id}
            to={`/admin/${id}/players`}
          >
            <Card>
              <Card.Header className="flex flex-row items-center justify-between gap-2">
                <Card.Title>{name}</Card.Title>
                <EventStatus status={status} />
              </Card.Header>
              <Card.Content className="text-sm text-muted">
                {players} / {MAX_PLAYERS} 人，{rounds} 輪
              </Card.Content>
            </Card>
          </Link>
        ))}
      </main>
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
    </div>
  );
}
