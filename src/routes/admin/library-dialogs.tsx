import { useMutation, useQuery } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { MAX_MISSIONS } from "../../../shared/limits";
import { CheckList } from "../../components/check-list";
import { FormModal } from "../../components/form-modal";
import { Notice } from "../../components/layout";
import { Pick } from "../../components/pick";
import { useRun } from "../../lib/use-run";
import { SetFields } from "./library";
import { useAdminPage } from "./shell";

/** Copies cards of the library into the event: a whole set, or some of it. */
export function PickCards({ onClose }: { onClose: () => void }) {
  const { data, key } = useAdminPage();
  const sets = useQuery(api.library.sets, {});
  const pick = useMutation(api.admin.library.pick);
  const { isBusy, run } = useRun();
  const [asked, setAsked] = useState<string | null>(null);
  // Every card of a set is wanted until it is taken out.
  const [skipped, setSkipped] = useState<readonly string[]>([]);
  const setId = asked ?? sets?.[0]?.id ?? null;
  const found = useQuery(api.library.cards, setId ? { setId } : "skip");

  const cards = found?.cards ?? [];
  const chosen = cards.filter(({ id }) => !skipped.includes(id));
  const room = MAX_MISSIONS - data.missions.length;
  const isEmpty = sets?.length === 0;
  return (
    <FormModal
      action={isEmpty ? "知道了" : `加入 ${chosen.length} 張`}
      isBusy={isBusy}
      isDisabled={!isEmpty && (chosen.length === 0 || chosen.length > room)}
      onClose={onClose}
      onSave={() =>
        isEmpty
          ? Promise.resolve(true)
          : run(
              () => pick({ ...key, cardIds: chosen.map(({ id }) => id) }),
              `已加入 ${chosen.length} 張任務卡`
            )
      }
      title="從任務庫加入"
    >
      {isEmpty ? (
        <p>
          任務庫還是空的。在任何一場活動的「任務卡」頁按「分享到任務庫」，之後每一場都可以直接拿來用。
        </p>
      ) : (
        <>
          <Pick
            choices={(sets ?? []).map(({ cards: count, id, name }) => ({
              id,
              text: `${name}（${count} 張）`,
            }))}
            label="任務組"
            onChange={(id) => {
              setAsked(id);
              setSkipped([]);
            }}
            value={setId ?? ""}
          />
          <CheckList
            choices={cards.map(({ id, title }) => ({ id, text: title }))}
            hint={`加進來的是複本，之後可以在這場活動裡修改。這場活動還能加 ${room} 張`}
            label="要加入的任務卡"
            onChange={(wanted) =>
              setSkipped(
                cards.flatMap(({ id }) => (wanted.includes(id) ? [] : [id]))
              )
            }
            value={chosen.map(({ id }) => id)}
          />
        </>
      )}
    </FormModal>
  );
}

const NEW_SET = "new";

/** Copies cards of the event into the library, where anyone can read them. */
export function ShareCards({ onClose }: { onClose: () => void }) {
  const { data, key } = useAdminPage();
  const sets = useQuery(api.admin.library.list, { token: key.token });
  const share = useMutation(api.admin.library.share);
  const { errors, isBusy, run } = useRun({ "invalid-text": "name" });
  const [target, setTarget] = useState(NEW_SET);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [missionIds, setMissionIds] = useState(() =>
    data.missions.map(({ id }) => id)
  );
  const own = (sets ?? []).filter(({ canEdit }) => canEdit);
  return (
    <FormModal
      action={`分享 ${missionIds.length} 張`}
      errors={errors}
      isBusy={isBusy}
      isDisabled={missionIds.length === 0}
      onClose={onClose}
      onSave={() =>
        run(
          () =>
            share({
              ...key,
              missionIds,
              to:
                target === NEW_SET
                  ? { description, name }
                  : { setId: target as Id<"missionSets"> },
            }),
          "已分享到任務庫"
        )
      }
      title="分享到任務庫"
    >
      <Notice status="warning" title="分享後任何人都看得到">
        任務卡的標題、說明和配圖會顯示在首頁，不用登入。誰拿到哪一張不會公開。
      </Notice>
      {own.length === 0 ? null : (
        <Pick
          choices={[
            { id: NEW_SET, text: "新的任務組" },
            ...own.map(({ id, name: text }) => ({
              id,
              text: `加到「${text}」`,
            })),
          ]}
          label="分享到"
          onChange={setTarget}
          value={target}
        />
      )}
      {target === NEW_SET ? (
        <SetFields
          description={description}
          name={name}
          onDescription={setDescription}
          onName={setName}
        />
      ) : null}
      <CheckList
        choices={data.missions.map(({ id, title }) => ({ id, text: title }))}
        hint="分享的是複本，之後修改這場活動的任務卡不會改到任務庫"
        label="要分享的任務卡"
        onChange={setMissionIds}
        value={missionIds}
      />
    </FormModal>
  );
}
