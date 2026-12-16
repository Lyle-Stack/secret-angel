import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import { TEXT_MAX } from "../../../shared/limits";
import { parseName } from "../../../shared/text";
import { ImagePicker } from "../../components/image-picker";
import { Notice, Section } from "../../components/layout";
import { LogoutButton } from "../../components/logout-button";
import { PersonAvatar } from "../../components/person";
import { TextInput } from "../../components/text-input";
import { Button } from "../../components/ui/button";
import { Field, FieldLabel, Form } from "../../components/ui/field";
import { Input } from "../../components/ui/input";
import { prepareAvatar } from "../../lib/image";
import { useRun } from "../../lib/use-run";
import { usePlayerPage } from "./shell";

/** Screen 11. */
export function SettingsPage() {
  const { home, logout, token } = usePlayerPage();
  const { event, me } = home;
  const saveDisplayName = useMutation(api.player.saveDisplayName);
  const setAvatar = useMutation(api.player.setAvatar);
  const { errors, isBusy, run } = useRun({
    "name-taken": "displayName",
  });
  const [displayName, setDisplayName] = useState(me.displayName);
  const isEditable = event.status === "active";
  const parsed = parseName(displayName);

  return (
    <>
      {isEditable ? null : <Notice title="已經開始揭曉，名稱和頭像不能再改" />}
      <Section title="個人設定">
        <div className="flex items-center gap-4">
          <PersonAvatar name={me.displayName} size="lg" url={me.avatarUrl} />
          {isEditable ? (
            <div className="flex flex-wrap gap-2">
              <ImagePicker
                label={me.avatarUrl === null ? "上傳頭像" : "更換頭像"}
                onSend={(bytes) => setAvatar({ bytes, token })}
                prepare={prepareAvatar}
              />
              {me.avatarUrl === null ? null : (
                <Button
                  disabled={isBusy}
                  onClick={() =>
                    run(() => setAvatar({ bytes: null, token }), "頭像已移除")
                  }
                  size="sm"
                  variant="ghost"
                >
                  移除頭像
                </Button>
              )}
            </div>
          ) : null}
        </div>
        <Form
          className="flex flex-col gap-4"
          onSubmit={(submitted) => {
            submitted.preventDefault();
            void run(() => saveDisplayName({ displayName, token }), "已儲存");
          }}
          errors={errors}
        >
          <Field>
            <FieldLabel>真實姓名（由主辦人匯入，不可修改）</FieldLabel>
            <Input readOnly value={me.name} />
          </Field>
          <TextInput
            hint="其他人會看到這個名稱"
            isDisabled={!isEditable}
            isRequired
            label="顯示名稱"
            max={TEXT_MAX.name}
            name="displayName"
            onChange={setDisplayName}
            value={displayName}
          />
          {isEditable ? (
            <Button
              disabled={parsed === me.displayName}
              isPending={isBusy}
              type="submit"
            >
              儲存
            </Button>
          ) : null}
        </Form>
      </Section>
      <div>
        <LogoutButton onLogout={logout} />
      </div>
    </>
  );
}
