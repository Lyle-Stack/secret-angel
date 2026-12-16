import { Input, Label, NumberField, TextField } from "@heroui/react";
import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import { ERROR_MESSAGES } from "../../../shared/errors";
import { DEFAULT_POINTS, POINTS_MAX } from "../../../shared/limits";
import { arePointsValid, orderRounds } from "../../../shared/rounds";
import type { RoundPoints } from "../../../shared/rounds";
import { HOUR_MS, hourOf } from "../../../shared/time";
import { FormModal } from "../../components/form-modal";
import { Notice } from "../../components/layout";
import { Pick } from "../../components/pick";
import { useRun } from "../../lib/use-run";
import { useAdminPage } from "./shell";
import type { EventData } from "./shell";

type Round = EventData["rounds"][number];

const POINTS: { key: keyof RoundPoints; label: string }[] = [
  { key: "pointsCorrect", label: "猜中本人" },
  { key: "pointsRecognised", label: "被認出" },
  { key: "pointsDecoy", label: "搶分" },
];

const HOURS = Array.from({ length: 24 }, (_, hour) => ({
  id: String(hour),
  text: `${String(hour).padStart(2, "0")}:00`,
}));

/** Screen 6's form. What is wrong shows at once, by the server's own rules. */
export function RoundForm({
  now,
  onClose,
  round,
}: {
  now: number;
  onClose: () => void;
  round: Round | null;
}) {
  const { data, key } = useAdminPage();
  const save = useMutation(api.admin.rounds.save);
  const { isBusy, run } = useRun();
  const { event, rounds } = data;
  const [startsAt, setStartsAt] = useState<number | null>(
    () => round?.startsAt ?? rounds.at(-1)?.endsAt ?? hourOf(now) + HOUR_MS
  );
  const [endsAt, setEndsAt] = useState<number | null>(
    () => round?.endsAt ?? (startsAt === null ? null : startsAt + 24 * HOUR_MS)
  );
  const [points, setPoints] = useState<RoundPoints>(round ?? DEFAULT_POINTS);

  const problem = problemOf();

  function problemOf(): string | null {
    if (startsAt === null || endsAt === null) {
      return "請選日期";
    }
    if (!arePointsValid(points)) {
      return ERROR_MESSAGES["points-invalid"];
    }
    const next = { endsAt, startsAt };
    // Only a change of an existing round can break the order.
    const result = orderRounds(
      round
        ? rounds.map((each) => (each.id === round.id ? next : each))
        : [...rounds, next],
      { keepOrder: round !== null && event.status === "active" }
    );
    return result.ok ? null : ERROR_MESSAGES[result.problem];
  }

  return (
    <FormModal
      isBusy={isBusy}
      isOpen
      isReady={problem === null}
      onClose={onClose}
      onSave={() =>
        run(async () => {
          if (startsAt !== null && endsAt !== null) {
            await save({
              ...key,
              endsAt,
              pointsCorrect: points.pointsCorrect,
              pointsDecoy: points.pointsDecoy,
              pointsRecognised: points.pointsRecognised,
              roundId: round?.id ?? null,
              startsAt,
            });
          }
        }, "已儲存")
      }
      title={round ? `編輯第 ${round.number} 輪` : "新增輪次"}
    >
      <HourInput label="開始" onChange={setStartsAt} value={startsAt} />
      <HourInput label="結束" onChange={setEndsAt} value={endsAt} />
      <p className="text-sm text-muted">
        台北時間。結束的那個整點起就不能再猜，下一輪可以從同一個整點開始。
      </p>
      <div className="grid grid-cols-3 gap-2">
        {POINTS.map(({ key: field, label }) => (
          <NumberField
            fullWidth
            key={field}
            maxValue={POINTS_MAX}
            minValue={1}
            onChange={(value) => setPoints({ ...points, [field]: value })}
            step={1}
            value={points[field]}
            variant="secondary"
          >
            <Label>{label}</Label>
            <NumberField.Group>
              <NumberField.Input className="w-full" />
            </NumberField.Group>
          </NumberField>
        ))}
      </div>
      {problem === null ? null : <Notice status="warning" title={problem} />}
    </FormModal>
  );
}

const TAIPEI = 8 * HOUR_MS;

/** A day and a whole hour in Taipei. `null` while no day is picked. */
function HourInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: number | null) => void;
  value: number | null;
}) {
  // Moved by Taipei's eight hours, the UTC fields read as Taipei's.
  const [day, setDay] = useState(() =>
    value === null ? "" : new Date(value + TAIPEI).toISOString().slice(0, 10)
  );
  const [hour, setHour] = useState(() =>
    value === null ? 0 : new Date(value + TAIPEI).getUTCHours()
  );

  function change(nextDay: string, nextHour: number) {
    setDay(nextDay);
    setHour(nextHour);
    const midnight = Date.parse(`${nextDay}T00:00:00+08:00`);
    onChange(Number.isNaN(midnight) ? null : midnight + nextHour * HOUR_MS);
  }

  return (
    <div className="grid grid-cols-2 items-end gap-2">
      <TextField
        fullWidth
        onChange={(next) => change(next, hour)}
        type="date"
        value={day}
        variant="secondary"
      >
        <Label>{label}日期</Label>
        <Input />
      </TextField>
      <Pick
        choices={HOURS}
        label={`${label}時間`}
        onChange={(next) => change(day, Number(next))}
        value={String(hour)}
      />
    </div>
  );
}
