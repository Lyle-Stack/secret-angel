import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";

import { api } from "../../../convex/_generated/api";
import { TEXT_MAX } from "../../../shared/limits";
import { Confirm } from "../../components/confirm";
import { FormModal } from "../../components/form-modal";
import { Loading, Nothing, Section } from "../../components/layout";
import { ListTable } from "../../components/list-table";
import type { Column } from "../../components/list-table";
import { Photo } from "../../components/photo";
import { RowMenu } from "../../components/row-menu";
import { TextInput } from "../../components/text-input";
import { Button, buttonVariants } from "../../components/ui/button";
import { useRun } from "../../lib/use-run";
import { useOverview } from "./overview";

type CardSet = FunctionReturnType<typeof api.admin.library.list>[number];
type Card = NonNullable<
  FunctionReturnType<typeof api.library.cards>
>["cards"][number];

/** The sets of the library, or the cards of the one that `?set=` names. */
export function LibraryPage() {
  const { token } = useOverview();
  const [asked] = useSearchParams();
  const sets = useQuery(api.admin.library.list, { token });
  if (sets === undefined) {
    return <Loading />;
  }
  const opened = sets.find(({ id }) => id === asked.get("set"));
  return opened ? <SetCards set={opened} /> : <Sets sets={sets} />;
}

function Sets({ sets }: { sets: readonly CardSet[] }) {
  const { token } = useOverview();
  const removeSet = useMutation(api.admin.library.removeSet);
  const { run } = useRun();
  const [asked, setAsked] = useState<{
    set: CardSet;
    what: "edit" | "remove";
  } | null>(null);

  const columns: Column<CardSet>[] = [
    {
      cell: ({ description, id, name }) => (
        <>
          <Link className="font-medium text-primary" to={`?set=${id}`}>
            {name}
          </Link>
          {description ? (
            <p className="line-clamp-2 text-sm whitespace-pre-line text-muted-foreground">
              {description}
            </p>
          ) : null}
        </>
      ),
      grows: true,
      header: "任務組",
      id: "name",
      isRowHeader: true,
    },
    { cell: ({ cards }) => `${cards} 張`, header: "張數", id: "cards" },
    {
      align: "end",
      cell: (set) =>
        set.canEdit ? (
          <RowMenu
            items={[
              { id: "edit", text: "編輯" },
              { id: "remove", isDanger: true, text: "刪除" },
            ]}
            label={`「${set.name}」的操作`}
            onAction={(what) => setAsked({ set, what })}
          />
        ) : (
          <span className="text-sm text-muted-foreground">別人分享的</span>
        ),
      header: "操作",
      id: "actions",
      isHeaderHidden: true,
    },
  ];

  return (
    <Section title={`任務庫 ${sets.length} 組`}>
      <p className="text-sm text-muted-foreground">
        這裡的任務卡會顯示在首頁，任何人不用登入都看得到。要加入新的，請到活動的「任務卡」頁按「分享到任務庫」。
      </p>
      <ListTable
        columns={columns}
        empty={
          <Nothing title="任務庫還是空的">
            在活動的「任務卡」頁分享之後，每一場活動都可以直接拿來用
          </Nothing>
        }
        hrefOf={({ id }) => `?set=${id}`}
        label="任務庫"
        rows={sets}
      />
      {asked?.what === "edit" ? (
        <SetForm onClose={() => setAsked(null)} set={asked.set} />
      ) : null}
      {asked?.what === "remove" ? (
        <Confirm
          action="刪除"
          isDanger
          onClose={() => setAsked(null)}
          onConfirm={() =>
            run(() => removeSet({ setId: asked.set.id, token }), "已刪除")
          }
          title={`刪除「${asked.set.name}」？`}
        >
          整組 {asked.set.cards}{" "}
          張任務卡會從任務庫和首頁消失，無法復原。已經加進活動的任務卡不受影響。
        </Confirm>
      ) : null}
    </Section>
  );
}

function SetForm({ onClose, set }: { onClose: () => void; set: CardSet }) {
  const { token } = useOverview();
  const updateSet = useMutation(api.admin.library.updateSet);
  const { isBusy, run } = useRun();
  const [name, setName] = useState(set.name);
  const [description, setDescription] = useState(set.description);
  return (
    <FormModal
      isBusy={isBusy}
      onClose={onClose}
      onSave={() =>
        run(() => updateSet({ description, name, setId: set.id, token }))
      }
      title="編輯任務組"
    >
      <SetFields
        description={description}
        name={name}
        onDescription={setDescription}
        onName={setName}
      />
    </FormModal>
  );
}

/** What a set is called. Also asked when a new one is shared. */
export function SetFields({
  description,
  name,
  onDescription,
  onName,
}: {
  description: string;
  name: string;
  onDescription: (description: string) => void;
  onName: (name: string) => void;
}) {
  return (
    <>
      <TextInput
        isRequired
        label="任務組名稱"
        max={TEXT_MAX.setName}
        name="name"
        onChange={onName}
        value={name}
      />
      <TextInput
        label="說明（選填）"
        max={TEXT_MAX.setDescription}
        name="description"
        onChange={onDescription}
        rows={3}
        value={description}
      />
    </>
  );
}

function SetCards({ set }: { set: CardSet }) {
  const { token } = useOverview();
  const found = useQuery(api.library.cards, { setId: set.id });
  const removeCard = useMutation(api.admin.library.removeCard);
  const { run } = useRun();
  const [removed, setRemoved] = useState<Card | null>(null);

  const columns: Column<Card>[] = [
    {
      cell: ({ body, title }) => (
        <>
          <p className="font-medium">{title}</p>
          <p className="line-clamp-3 text-sm whitespace-pre-line text-muted-foreground">
            {body}
          </p>
        </>
      ),
      grows: true,
      header: "任務",
      id: "title",
      isRowHeader: true,
    },
    {
      cell: ({ imageUrl, title }) =>
        imageUrl === null ? null : (
          <Photo alt={`「${title}」的配圖`} isThumbnail url={imageUrl} />
        ),
      header: "配圖",
      id: "image",
    },
    ...(set.canEdit
      ? ([
          {
            align: "end",
            cell: (card) => (
              <Button
                onClick={() => setRemoved(card)}
                size="sm"
                variant="ghost"
              >
                移除
              </Button>
            ),
            header: "操作",
            id: "actions",
            isHeaderHidden: true,
          },
        ] satisfies Column<Card>[])
      : []),
  ];

  return (
    <Section
      actions={
        <>
          <Link
            className={buttonVariants({ size: "sm", variant: "outline" })}
            to="/admin/library"
          >
            {"<- 任務庫"}
          </Link>
          <Link
            className={buttonVariants({ size: "sm", variant: "ghost" })}
            to={`/cards/${set.id}`}
          >
            看公開頁面
          </Link>
        </>
      }
      title={`${set.name} ${set.cards} 張`}
    >
      {set.description ? (
        <p className="text-sm whitespace-pre-line text-muted-foreground">
          {set.description}
        </p>
      ) : null}
      {found ? (
        <ListTable
          columns={columns}
          empty={<Nothing title="這一組沒有任務卡了" />}
          label={`「${set.name}」的任務卡`}
          rows={found.cards}
        />
      ) : (
        <Loading />
      )}
      {removed ? (
        <Confirm
          action="移除"
          isDanger
          onClose={() => setRemoved(null)}
          onConfirm={() =>
            run(() => removeCard({ cardId: removed.id, token }), "已移除")
          }
          title={`從任務庫移除「${removed.title}」？`}
        >
          已經加進活動的任務卡不受影響。
        </Confirm>
      ) : null}
    </Section>
  );
}
