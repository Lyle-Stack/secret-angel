import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { TEXT_MAX } from "../../../shared/limits";
import { CheckList } from "../../components/check-list";
import { Confirm } from "../../components/confirm";
import { FormModal } from "../../components/form-modal";
import { Loading, Section } from "../../components/layout";
import { ListTable } from "../../components/list-table";
import type { Column } from "../../components/list-table";
import { ShortName } from "../../components/person";
import { RowMenu } from "../../components/row-menu";
import { TextInput } from "../../components/text-input";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "../../components/ui/dialog";
import { copy } from "../../lib/copy";
import { siteLink } from "../../lib/site-link";
import { useRun } from "../../lib/use-run";
import { useOverview } from "./overview";

type Account = FunctionReturnType<typeof api.admin.accounts.list>[number];
type Asked = "disable" | "events" | "reset";

/** A PIN as it was made. It cannot be read again. */
interface NewPin {
  name: string;
  pin: string;
}

/** Who can open the admin pages. For super admins only. */
export function AccountsPage() {
  const { data, token } = useOverview();
  const accounts = useQuery(api.admin.accounts.list, { token });
  const setDisabled = useMutation(api.admin.accounts.setDisabled);
  const resetPin = useMutation(api.admin.accounts.resetPin);
  const { isBusy, run } = useRun();
  const [isCreating, setIsCreating] = useState(false);
  const [asked, setAsked] = useState<{ account: Account; what: Asked } | null>(
    null
  );
  const [newPin, setNewPin] = useState<NewPin | null>(null);

  if (accounts === undefined) {
    return <Loading />;
  }
  const close = () => setAsked(null);
  const columns: Column<Account>[] = [
    {
      cell: ({ isMe, name }) => (
        <>
          <ShortName name={name} />
          {isMe ? (
            <span className="text-xs text-muted-foreground">（你）</span>
          ) : null}
        </>
      ),
      header: "登入名稱",
      id: "name",
      isRowHeader: true,
    },
    {
      cell: ({ isDisabled, role }) => (
        <div className="flex flex-col">
          <Badge variant={role === "super" ? "primary" : "default"}>
            {role === "super" ? "最高管理員" : "活動管理員"}
          </Badge>
          <Badge variant={isDisabled ? "destructive" : "success"}>
            {isDisabled ? "已停用" : "可以登入"}
          </Badge>
        </div>
      ),
      header: "身分和狀態",
      id: "role",
    },
    {
      cell: ({ eventIds, role }) =>
        role === "super"
          ? "全部活動"
          : data.events
              .filter(({ id }) => eventIds.includes(id))
              .map(({ name }) => name)
              .join("、") || "（沒有）",
      grows: true,
      header: "負責的活動",
      id: "events",
    },
    {
      align: "end",
      // Nobody can change a super admin from here, so as not to lock them out.
      cell: (account) =>
        account.role === "super" ? null : (
          <RowMenu
            isDisabled={isBusy}
            items={[
              { id: "events", text: "指派活動" },
              { id: "reset", text: "重設密碼" },
              account.isDisabled
                ? { id: "enable", text: "恢復使用" }
                : { id: "disable", isDanger: true, text: "停用" },
            ]}
            label={`${account.name} 的操作`}
            onAction={(what) => {
              if (what === "enable") {
                void run(
                  () =>
                    setDisabled({
                      adminId: account.id,
                      isDisabled: false,
                      token,
                    }),
                  `${account.name} 可以登入了`
                );
              } else {
                setAsked({ account, what });
              }
            }}
          />
        ),
      header: "操作",
      id: "actions",
      isHeaderHidden: true,
    },
  ];

  return (
    <Section
      actions={
        <Button onClick={() => setIsCreating(true)} size="sm">
          新增活動管理員
        </Button>
      }
      title={`管理員 ${accounts.length} 位`}
    >
      <p className="text-sm text-muted-foreground">
        最高管理員管理全部活動和管理員。活動管理員只能進入被指派的活動，不能建立或刪除活動。
      </p>
      <ListTable label="管理員" columns={columns} rows={accounts} />
      {isCreating ? (
        <CreateForm
          onClose={() => setIsCreating(false)}
          onCreated={setNewPin}
        />
      ) : null}
      {asked?.what === "events" ? (
        <EventsForm account={asked.account} onClose={close} />
      ) : null}
      {asked?.what === "reset" ? (
        <Confirm
          action="重設密碼"
          onClose={close}
          onConfirm={() =>
            run(async () => {
              const { pin } = await resetPin({
                adminId: asked.account.id,
                token,
              });
              setNewPin({ name: asked.account.name, pin });
            })
          }
          title={`重設 ${asked.account.name} 的密碼？`}
        >
          會產生新的 4 碼密碼，並登出這個人的所有裝置。
        </Confirm>
      ) : null}
      {asked?.what === "disable" ? (
        <Confirm
          action="停用"
          isDanger
          onClose={close}
          onConfirm={() =>
            run(
              () =>
                setDisabled({
                  adminId: asked.account.id,
                  isDisabled: true,
                  token,
                }),
              `已停用 ${asked.account.name}`
            )
          }
          title={`停用 ${asked.account.name}？`}
        >
          會登出這個人的所有裝置，也不能再登入。之後可以恢復。
        </Confirm>
      ) : null}
      {newPin ? (
        <PinDialog newPin={newPin} onClose={() => setNewPin(null)} />
      ) : null}
    </Section>
  );
}

function CreateForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (newPin: NewPin) => void;
}) {
  const { token } = useOverview();
  const create = useMutation(api.admin.accounts.create);
  const { errors, isBusy, run } = useRun({ "name-taken": "name" });
  const [name, setName] = useState("");
  const [eventIds, setEventIds] = useState<Id<"events">[]>([]);
  return (
    <FormModal
      action="新增"
      errors={errors}
      isBusy={isBusy}
      onClose={onClose}
      onSave={() =>
        run(async () => {
          const { pin } = await create({ eventIds, name, token });
          onCreated({ name: name.trim(), pin });
        })
      }
      title="新增活動管理員"
    >
      <TextInput
        hint="登入用。不能和任何組員的名字相同，也不要讓組員知道"
        isRequired
        label="登入名稱"
        max={TEXT_MAX.name}
        name="name"
        onChange={setName}
        value={name}
      />
      <EventChoice onChange={setEventIds} value={eventIds} />
    </FormModal>
  );
}

function EventsForm({
  account,
  onClose,
}: {
  account: Account;
  onClose: () => void;
}) {
  const { token } = useOverview();
  const setEvents = useMutation(api.admin.accounts.setEvents);
  const { isBusy, run } = useRun();
  const [eventIds, setEventIds] = useState(account.eventIds);
  return (
    <FormModal
      isBusy={isBusy}
      onClose={onClose}
      onSave={() =>
        run(() => setEvents({ adminId: account.id, eventIds, token }), "已儲存")
      }
      title={`${account.name} 負責的活動`}
    >
      <EventChoice onChange={setEventIds} value={eventIds} />
    </FormModal>
  );
}

function EventChoice({
  onChange,
  value,
}: {
  onChange: (value: Id<"events">[]) => void;
  value: Id<"events">[];
}) {
  const { data } = useOverview();
  return (
    <CheckList
      choices={data.events.map(({ id, name }) => ({ id, text: name }))}
      hint="這個人看得到這些活動的全部內容，包含答案"
      label="負責的活動"
      onChange={onChange}
      value={value}
    />
  );
}

function PinDialog({
  newPin: { name, pin },
  onClose,
}: {
  newPin: NewPin;
  onClose: () => void;
}) {
  return (
    // It cannot be read again, so a press beside it does not close it.
    <Dialog
      disablePointerDismissal
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      open
    >
      <DialogContent className="max-w-100">
        <DialogTitle>{name} 的密碼</DialogTitle>
        <p className="text-3xl font-semibold text-primary tabular-nums">
          {pin}
        </p>
        <p>只會顯示這一次，請現在就告訴本人。忘記的話只能重設。</p>
        <DialogFooter>
          <Button
            onClick={() =>
              copy(
                `管理後台：${siteLink("/admin")}\n名稱：${name}\n密碼：${pin}`,
                "登入資料"
              )
            }
            variant="secondary"
          >
            複製登入資料
          </Button>
          <DialogClose render={<Button />}>完成</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
