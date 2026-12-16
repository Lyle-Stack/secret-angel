import { Button, Card, Chip } from "@heroui/react";
import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import { MAX_MISSIONS, TEXT_MAX } from "../../../shared/limits";
import { parseText } from "../../../shared/text";
import { Confirm } from "../../components/confirm";
import { FormModal } from "../../components/form-modal";
import { ImagePicker } from "../../components/image-picker";
import { Section } from "../../components/layout";
import { TextInput } from "../../components/text-input";
import { preparePhoto } from "../../lib/image";
import { useRun } from "../../lib/use-run";
import { useAdminPage, useAnswers } from "./shell";
import type { Answers, EventData } from "./shell";

type Mission = EventData["missions"][number];

/** Screen 5. */
export function MissionsPage() {
  const { data } = useAdminPage();
  const { answers, toggle } = useAnswers();
  const [edited, setEdited] = useState<"new" | Mission | null>(null);
  const { event, missions } = data;
  const isEditable = event.status === "draft" || event.status === "active";
  const unused = missions.filter(({ usedBy }) => usedBy === 0).length;

  return (
    <Section
      actions={
        <>
          {toggle}
          {isEditable ? (
            <Button
              isDisabled={missions.length >= MAX_MISSIONS}
              onPress={() => setEdited("new")}
              size="sm"
            >
              新增任務卡
            </Button>
          ) : null}
        </>
      }
      title={`任務卡 ${missions.length} 張，${unused} 張沒人用`}
    >
      {missions.length === 0 ? (
        <p className="text-muted">
          還沒有任務卡。建議至少和人數一樣多，每個人才會不同。
        </p>
      ) : null}
      <div className="grid gap-3 md:grid-cols-2">
        {missions.map((mission) => (
          <MissionCard
            answers={answers}
            isEditable={isEditable}
            key={mission.id}
            mission={mission}
            onEdit={() => setEdited(mission)}
          />
        ))}
      </div>
      {edited ? (
        <MissionForm
          mission={edited === "new" ? null : edited}
          onClose={() => setEdited(null)}
        />
      ) : null}
    </Section>
  );
}

function MissionCard({
  answers,
  isEditable,
  mission,
  onEdit,
}: {
  answers: Answers | null;
  isEditable: boolean;
  mission: Mission;
  onEdit: () => void;
}) {
  const { data, key } = useAdminPage();
  const remove = useMutation(api.admin.missions.remove);
  const setImage = useMutation(api.admin.missions.setImage);
  const { isBusy, run } = useRun();
  const { body, id, imageUrl, title, usedBy } = mission;
  const holders = answers
    ?.filter(({ missionId }) => missionId === id)
    .map(
      ({ angelId }) => data.players.find((each) => each.id === angelId)?.name
    );

  return (
    <Card variant="secondary">
      <Card.Header className="flex flex-row items-start justify-between gap-2">
        <Card.Title>{title}</Card.Title>
        <Chip size="sm" variant="soft">
          {usedBy === 0 ? "沒人用" : `${usedBy} 人使用`}
        </Chip>
      </Card.Header>
      <Card.Content className="flex flex-col gap-2">
        {body ? <p className="text-sm whitespace-pre-line">{body}</p> : null}
        {imageUrl === null ? null : (
          <img
            alt={`「${title}」的配圖`}
            className="max-h-48 w-full rounded-xl object-contain"
            src={imageUrl}
          />
        )}
        {holders && holders.length > 0 ? (
          <p className="text-sm text-muted">給：{holders.join("、")}</p>
        ) : null}
      </Card.Content>
      {isEditable ? (
        <Card.Footer className="flex flex-wrap gap-2">
          <Button onPress={onEdit} size="sm" variant="secondary">
            編輯
          </Button>
          <ImagePicker
            label={imageUrl === null ? "加配圖" : "換配圖"}
            onSend={(bytes) => setImage({ ...key, bytes, missionId: id })}
            prepare={preparePhoto}
          />
          {imageUrl === null ? null : (
            <Button
              isDisabled={isBusy}
              onPress={() =>
                run(() => setImage({ ...key, bytes: null, missionId: id }))
              }
              size="sm"
              variant="ghost"
            >
              移除配圖
            </Button>
          )}
          <Confirm
            action="刪除"
            isDanger
            onConfirm={() => run(() => remove({ ...key, missionId: id }))}
            title={`刪除「${title}」？`}
            trigger={
              <Button isDisabled={usedBy > 0} size="sm" variant="ghost">
                刪除
              </Button>
            }
          >
            刪除後無法復原。
          </Confirm>
          {usedBy > 0 ? (
            <p className="text-xs text-muted">有 {usedBy} 人正在用，不能刪除</p>
          ) : null}
        </Card.Footer>
      ) : null}
    </Card>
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
      isOpen
      isReady={
        parseText(title, TEXT_MAX.missionTitle, { required: true }) !== null &&
        parseText(body, TEXT_MAX.missionBody) !== null
      }
      onClose={onClose}
      onSave={() =>
        run(() => save({ ...key, body, missionId: mission?.id ?? null, title }))
      }
      title={mission ? "編輯任務卡" : "新增任務卡"}
    >
      <TextInput
        label="標題"
        max={TEXT_MAX.missionTitle}
        onChange={setTitle}
        value={title}
      />
      <TextInput
        hint="儲存後可以再加配圖"
        label="說明（選填）"
        max={TEXT_MAX.missionBody}
        onChange={setBody}
        rows={5}
        value={body}
      />
    </FormModal>
  );
}
