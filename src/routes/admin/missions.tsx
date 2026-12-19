import { useMutation, useQuery } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import { MAX_MISSIONS, TEXT_MAX } from "../../../shared/limits";
import { Confirm } from "../../components/confirm";
import { FormModal } from "../../components/form-modal";
import { ImagePicker } from "../../components/image-picker";
import { Nothing, Section } from "../../components/layout";
import { ListTable } from "../../components/list-table";
import type { Column } from "../../components/list-table";
import { ShortName } from "../../components/person";
import { Photo } from "../../components/photo";
import { RowMenu } from "../../components/row-menu";
import { TextInput } from "../../components/text-input";
import { Button } from "../../components/ui/button";
import { preparePhoto } from "../../lib/image";
import { useRun } from "../../lib/use-run";
import { ExportTasks, PickTasks } from "./library-dialogs";
import { useAdminPage, useAnswers } from "./shell";
import type { EventData } from "./shell";

type Mission = EventData["missions"][number];

/** Screen 5. */
export function MissionsPage() {
  const { data, key } = useAdminPage();
  const { answers, toggle } = useAnswers();
  const remove = useMutation(api.admin.missions.remove);
  const setImage = useMutation(api.admin.missions.setImage);
  const { run } = useRun();
  const [edited, setEdited] = useState<"new" | Mission | null>(null);
  const [removed, setRemoved] = useState<Mission | null>(null);
  const [library, setLibrary] = useState<"export" | "pick" | null>(null);
  // Only whoever keeps the library's file has a use for the export.
  const me = useQuery(api.admin.accounts.me, { token: key.token });
  const { event, missions, players } = data;
  const isEditable = event.status === "draft" || event.status === "active";
  const unused = missions.filter(({ usedBy }) => usedBy === 0).length;

  function holdersOf(mission: Mission) {
    if (mission.usedBy === 0) {
      return "沒人用";
    }
    return answers
      ? answers
          .filter(({ missionId }) => missionId === mission.id)
          .map(({ angelId }) => (
            <ShortName
              key={angelId}
              name={players.find(({ id }) => id === angelId)?.name ?? ""}
            />
          ))
      : `${mission.usedBy} 人`;
  }

  const columns: Column<Mission>[] = [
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
      cell: ({ id, imageUrl, title }) => (
        <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-2">
          {imageUrl === null ? null : (
            <Photo alt={`「${title}」的配圖`} isThumbnail url={imageUrl} />
          )}
          {isEditable ? (
            <ImagePicker
              label={imageUrl === null ? "加配圖" : "換配圖"}
              onSend={(bytes) => setImage({ ...key, bytes, missionId: id })}
              prepare={preparePhoto}
            />
          ) : null}
        </div>
      ),
      header: "配圖",
      id: "image",
    },
    { cell: holdersOf, header: "使用", id: "usedBy" },
    ...(isEditable
      ? ([
          {
            align: "end",
            cell: (mission) => (
              <RowMenu
                items={[
                  { id: "edit", text: "編輯" },
                  ...(mission.imageUrl === null
                    ? []
                    : [{ id: "no-image" as const, text: "移除配圖" }]),
                  // The server refuses while somebody has the card.
                  ...(mission.usedBy > 0
                    ? []
                    : [
                        { id: "remove" as const, isDanger: true, text: "刪除" },
                      ]),
                ]}
                label={`「${mission.title}」的操作`}
                onAction={(what) => {
                  if (what === "edit") {
                    setEdited(mission);
                  } else if (what === "remove") {
                    setRemoved(mission);
                  } else {
                    void run(() =>
                      setImage({ ...key, bytes: null, missionId: mission.id })
                    );
                  }
                }}
              />
            ),
            header: "操作",
            id: "actions",
            isHeaderHidden: true,
          },
        ] satisfies Column<Mission>[])
      : []),
  ];

  return (
    <Section
      actions={
        <>
          {toggle}
          {isEditable ? (
            <Button
              disabled={missions.length >= MAX_MISSIONS}
              onClick={() => setEdited("new")}
              size="sm"
            >
              新增任務卡
            </Button>
          ) : null}
          {isEditable ? (
            <Button
              disabled={missions.length >= MAX_MISSIONS}
              onClick={() => setLibrary("pick")}
              size="sm"
              variant="outline"
            >
              從任務庫加入
            </Button>
          ) : null}
          {me?.role === "super" && missions.length > 0 ? (
            <Button
              onClick={() => setLibrary("export")}
              size="sm"
              variant="outline"
            >
              匯出 JSON
            </Button>
          ) : null}
        </>
      }
      title={`任務卡 ${missions.length} 張，${unused} 張沒人用`}
    >
      <ListTable
        label="任務卡"
        columns={columns}
        rows={missions}
        empty={
          <Nothing title="還沒有任務卡">
            建議至少和人數一樣多，每個人才會不同
          </Nothing>
        }
      />
      {edited ? (
        <MissionForm
          mission={edited === "new" ? null : edited}
          onClose={() => setEdited(null)}
        />
      ) : null}
      {library === "pick" ? (
        <PickTasks onClose={() => setLibrary(null)} />
      ) : null}
      {library === "export" ? (
        <ExportTasks onClose={() => setLibrary(null)} />
      ) : null}
      {removed ? (
        <Confirm
          action="刪除"
          isDanger
          onClose={() => setRemoved(null)}
          onConfirm={() =>
            run(() => remove({ ...key, missionId: removed.id }), "已刪除")
          }
          title={`刪除「${removed.title}」？`}
        >
          刪除後無法復原。
        </Confirm>
      ) : null}
    </Section>
  );
}

function MissionForm({
  mission,
  onClose,
}: {
  mission: Mission | null;
  onClose: () => void;
}) {
  const { key } = useAdminPage();
  const save = useMutation(api.admin.missions.save);
  const { isBusy, run } = useRun();
  const [title, setTitle] = useState(mission?.title ?? "");
  const [body, setBody] = useState(mission?.body ?? "");
  return (
    <FormModal
      isBusy={isBusy}
      onClose={onClose}
      onSave={() =>
        run(() => save({ ...key, body, missionId: mission?.id ?? null, title }))
      }
      title={mission ? "編輯任務卡" : "新增任務卡"}
    >
      <TextInput
        isRequired
        label="標題"
        max={TEXT_MAX.missionTitle}
        name="title"
        onChange={setTitle}
        value={title}
      />
      <TextInput
        hint="儲存後可以再加配圖"
        label="說明（選填）"
        max={TEXT_MAX.missionBody}
        name="body"
        onChange={setBody}
        rows={5}
        value={body}
      />
    </FormModal>
  );
}
