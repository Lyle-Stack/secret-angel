import { useMutation } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";

import { api } from "../../../convex/_generated/api";
import {
  inBatches,
  libraryFile,
  parseTags,
  tagsOf,
} from "../../../shared/library";
import {
  ADD_MAX_BYTES,
  ADD_MAX_PICTURES,
  MAX_MISSIONS,
  MAX_TASK_TAGS,
  TEXT_MAX,
} from "../../../shared/limits";
import { CheckList } from "../../components/check-list";
import { FormModal } from "../../components/form-modal";
import { Loading } from "../../components/layout";
import { TaskPicture, useTaskFilter } from "../../components/task-filter";
import { TextInput } from "../../components/text-input";
import { Button } from "../../components/ui/button";
import { HINT, LABEL } from "../../components/ui/field";
import { messageOf, ToldError } from "../../lib/errors";
import { download, readPicture, useLibrary } from "../../lib/library";
import { useRun } from "../../lib/use-run";
import { useAdminPage } from "./shell";

/**
 * Copies tasks of the library into the event, each with its picture. All the
 * pictures are read before anything is sent, so one that cannot be read adds
 * nothing. More than ten pictures go in several calls, and the form stays
 * until the last one ended. Should a later call fail, the cards of the earlier
 * ones are in: the toast says how many, they show here as taken, and pressing
 * again sends only the rest.
 */
export function PickTasks({ onClose }: { onClose: () => void }) {
  const { data, key } = useAdminPage();
  const library = useLibrary();
  const addMany = useMutation(api.admin.missions.addMany);
  const { isBusy, run } = useRun();
  const [wanted, setWanted] = useState<readonly string[]>([]);
  const tasks = library ?? [];
  const { controls, shown } = useTaskFilter(tasks);

  // A task is told by its title, in the library and here.
  const taken = new Set(data.missions.map(({ title }) => title));
  const isFree = ({ title }: { title: string }) => !taken.has(title);
  const chosen = tasks.filter(
    (task) => wanted.includes(task.title) && isFree(task)
  );
  const room = MAX_MISSIONS - data.missions.length;
  const hasNothing = tasks.length === 0;
  const free = shown.filter(isFree).map(({ title }) => title);

  if (library === undefined) {
    return (
      <FormModal
        isBusy={false}
        isDisabled
        onClose={onClose}
        onSave={() => Promise.resolve(false)}
        title="從任務庫加入"
      >
        <Loading />
      </FormModal>
    );
  }
  return (
    <FormModal
      action={hasNothing ? "知道了" : `加入 ${chosen.length} 張`}
      isBusy={isBusy}
      isDisabled={!hasNothing && (chosen.length === 0 || chosen.length > room)}
      isKeptWhileBusy
      onClose={onClose}
      onSave={() =>
        hasNothing
          ? Promise.resolve(true)
          : run(async () => {
              const cards = await Promise.all(
                chosen.map(async ({ body, image, title }) => ({
                  body,
                  title,
                  ...(image === null
                    ? {}
                    : {
                        image: await readPicture(image).catch(() => {
                          throw new ToldError(
                            `「${title}」的配圖讀不到，沒有加入任何任務卡。請先取消勾選它，或稍後再試`
                          );
                        }),
                      }),
                }))
              );
              const parts = inBatches(cards, [
                { limit: ADD_MAX_PICTURES, of: ({ image }) => (image ? 1 : 0) },
                {
                  limit: ADD_MAX_BYTES,
                  of: ({ image }) => image?.byteLength ?? 0,
                },
              ]);
              let added = 0;
              for (const part of parts) {
                try {
                  added += await addMany({ ...key, cards: part });
                } catch (error) {
                  throw added === 0
                    ? error
                    : new ToldError(
                        `已加入 ${added} 張，其餘沒有加入：${messageOf(error)}。再按一次可以加入剩下的`
                      );
                }
              }
              // The server leaves out what the event got in the meantime.
              const left = cards.length - added;
              toast.success(
                left === 0
                  ? `已加入 ${added} 張任務卡`
                  : `已加入 ${added} 張任務卡，另外 ${left} 張已經在這場活動裡`
              );
            })
      }
      title="從任務庫加入"
    >
      {hasNothing ? (
        <p>{library === null ? "任務庫暫時無法顯示。" : "任務庫還是空的。"}</p>
      ) : (
        <>
          {controls}
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={free.every((title) => wanted.includes(title))}
              onClick={() => setWanted([...new Set([...wanted, ...free])])}
              size="sm"
              variant="outline"
            >
              全選這 {free.length} 個
            </Button>
            <Button
              disabled={chosen.length === 0}
              onClick={() => setWanted([])}
              size="sm"
              variant="ghost"
            >
              全部取消
            </Button>
          </div>
          <CheckList
            choices={shown.map((task) => ({
              before: (
                <TaskPicture className="size-10" image={task.image} isSmall />
              ),
              id: task.title,
              isDisabled: !isFree(task),
              note: isFree(task)
                ? task.tags.map((tag) => `#${tag}`).join(" ")
                : "（已在這場活動裡）",
              text: task.title,
            }))}
            hint={`加進來的是複本，配圖也一起複製，之後可以在這場活動裡修改。這場活動還能加 ${room} 張，已選 ${chosen.length} 張`}
            label="要加入的任務"
            onChange={setWanted}
            value={wanted}
          />
        </>
      )}
    </FormModal>
  );
}

/**
 * Writes cards of the event as a file like the library's, for whoever keeps
 * the repository to put into it. Nothing is sent anywhere: the cards are the
 * ones this page already shows.
 */
export function ExportTasks({ onClose }: { onClose: () => void }) {
  const { data } = useAdminPage();
  const library = useLibrary();
  const [asked, setAsked] = useState<readonly string[] | null>(null);
  const [usedTags, setUsedTags] = useState<readonly string[]>([]);
  const [newTags, setNewTags] = useState("");

  const known = new Set((library ?? []).map(({ title }) => title));
  // The library tells tasks by their title, so one of each.
  const cards = data.missions.filter(
    ({ title }, at, all) => all.findIndex((each) => each.title === title) === at
  );
  // Until something is chosen: every card that the library does not have.
  const wanted =
    asked ?? cards.filter(({ title }) => !known.has(title)).map(({ id }) => id);
  const chosen = cards.filter(({ id }) => wanted.includes(id));
  const tagsOfAll = (typed: string) =>
    parseTags([...usedTags, typed].join(" "));
  const tags = tagsOfAll(newTags);

  return (
    <FormModal
      action={`下載 ${chosen.length} 個任務`}
      isBusy={false}
      // Until the library is read, no card is known to be in it already.
      isDisabled={library === undefined || chosen.length === 0}
      onClose={onClose}
      onSave={() => {
        // The form does not come here while the field of the tags is wrong.
        if (tags === null) {
          return Promise.resolve(false);
        }
        download(
          "library-tasks.json",
          libraryFile(
            chosen.map(({ body, title }) => ({
              body,
              image: null,
              tags,
              title,
            }))
          )
        );
        toast.success(`已下載 ${chosen.length} 個任務`);
        return Promise.resolve(true);
      }}
      title="匯出 JSON"
    >
      <p className={HINT}>
        下載的檔案和 <code>public/library.json</code>{" "}
        同一個格式。把裡面的任務貼進那個檔案的 <code>tasks</code>，commit
        並部署後，就會出現在首頁的任務庫。配圖不會匯出。
      </p>
      {library && tagsOf(library).length > 0 ? (
        <fieldset className="flex min-w-0 flex-col gap-1">
          <legend className={LABEL}>用過的標籤</legend>
          <div className="flex flex-wrap gap-1">
            {tagsOf(library).map(({ tag }) => {
              const isOn = usedTags.includes(tag);
              return (
                <Button
                  aria-pressed={isOn}
                  key={tag}
                  onClick={() =>
                    setUsedTags(
                      isOn
                        ? usedTags.filter((each) => each !== tag)
                        : [...usedTags, tag]
                    )
                  }
                  size="sm"
                  variant={isOn ? "default" : "ghost"}
                >
                  {tag}
                </Button>
              );
            })}
          </div>
        </fieldset>
      ) : null}
      <TextInput
        check={(typed) =>
          tagsOfAll(typed) === null
            ? `標籤合計最多 ${MAX_TASK_TAGS} 個，每個最多 ${TEXT_MAX.tag} 個字`
            : null
        }
        hint="用空格分開。這裡選的標籤會加在匯出的每一個任務上，個別的再到檔案裡改"
        label="新標籤（選填）"
        max={MAX_TASK_TAGS * (TEXT_MAX.tag + 1)}
        name="tags"
        onChange={setNewTags}
        value={newTags}
      />
      <CheckList
        choices={cards.map(({ id, title }) => ({
          id,
          note: known.has(title) ? "（任務庫已有同標題的任務）" : undefined,
          text: title,
        }))}
        hint="標題相同的任務卡只列一張"
        label="要匯出的任務卡"
        onChange={setAsked}
        value={wanted}
      />
    </FormModal>
  );
}
