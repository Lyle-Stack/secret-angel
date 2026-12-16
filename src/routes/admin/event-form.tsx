import { useState } from "react";

import { TEXT_MAX } from "../../../shared/limits";
import { FormModal } from "../../components/form-modal";
import { TextInput } from "../../components/text-input";
import { useRun } from "../../lib/use-run";

interface Details {
  description: string;
  name: string;
}

/** Mounted while open, so that it starts from the present text each time. */
export function EventForm({
  initial,
  onClose,
  onSave,
  title,
}: {
  initial: Details;
  onClose: () => void;
  onSave: (details: Details) => Promise<unknown>;
  title: string;
}) {
  const { isBusy, run } = useRun();
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  return (
    <FormModal
      isBusy={isBusy}
      onClose={onClose}
      onSave={() => run(() => onSave({ description, name }))}
      title={title}
    >
      <TextInput
        isRequired
        label="活動名稱"
        max={TEXT_MAX.eventName}
        name="name"
        onChange={setName}
        value={name}
      />
      <TextInput
        hint="登入頁會顯示"
        label="說明（選填）"
        max={TEXT_MAX.eventDescription}
        name="description"
        onChange={setDescription}
        rows={4}
        value={description}
      />
    </FormModal>
  );
}
