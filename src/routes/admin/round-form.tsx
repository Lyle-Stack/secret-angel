import { NumberField } from "@base-ui/react/number-field";
import { useMutation } from "convex/react";
import { useState } from "react";

import { api } from "../../../convex/_generated/api";
import { ERROR_MESSAGES } from "../../../shared/errors";
import { DEFAULT_POINTS, POINTS_MAX } from "../../../shared/limits";
import { arePointsValid, orderRounds } from "../../../shared/rounds";
import type { RoundPoints } from "../../../shared/rounds";
import { HOUR_MS, hourOf } from "../../../shared/time";
import { FormModal } from "../../components/form-modal";
import { HourPicker } from "../../components/hour-picker";
import { Field, FieldLabel } from "../../components/ui/field";
import { Input } from "../../components/ui/input";
import { serverNow } from "../../lib/clock";
import { useRun } from "../../lib/use-run";
import { useAdminPage } from "./shell";
import type { EventData } from "./shell";

type Round = EventData["rounds"][number];

const POINTS: { key: keyof RoundPoints; label: string }[] = [
  { key: "pointsCorrect", label: "猜中本人" },
  { key: "pointsRecognised", label: "被認出" },
  { key: "pointsDecoy", label: "搶分" },
];

/** Screen 6's form. What is wrong shows at once, by the server's own rules. */
export function RoundForm({
  onClose,
  round,
}: {
  onClose: () => void;
  round: Round | null;
}) {
  const { data, key } = useAdminPage();
  const save = useMutation(api.admin.rounds.save);
  const { isBusy, run } = useRun();
  const { event, rounds } = data;
  const [startsAt, setStartsAt] = useState<number | null>(
    () =>
      round?.startsAt ?? rounds.at(-1)?.endsAt ?? hourOf(serverNow()) + HOUR_MS
  );
  const [endsAt, setEndsAt] = useState<number | null>(
    () => round?.endsAt ?? (startsAt === null ? null : startsAt + 24 * HOUR_MS)
  );
  const [points, setPoints] = useState<RoundPoints>(round ?? DEFAULT_POINTS);

  // While it is being saved, the list may already hold this very round.
  const timeProblem = isBusy ? null : timeProblemOf();
  const pointsProblem = arePointsValid(points)
    ? null
    : ERROR_MESSAGES["points-invalid"];

  function timeProblemOf(): string | null {
    if (startsAt === null || endsAt === null) {
      return "請選開始和結束時間";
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

  async function send(): Promise<boolean> {
    if (
      (timeProblem ?? pointsProblem) !== null ||
      startsAt === null ||
      endsAt === null
    ) {
      return false;
    }
    return await run(
      () =>
        save({
          ...key,
          endsAt,
          pointsCorrect: points.pointsCorrect,
          pointsDecoy: points.pointsDecoy,
          pointsRecognised: points.pointsRecognised,
          roundId: round?.id ?? null,
          startsAt,
        }),
      "已儲存"
    );
  }

  return (
    <FormModal
      isBusy={isBusy}
      onClose={onClose}
      onSave={send}
      title={round ? `編輯第 ${round.number} 輪` : "新增輪次"}
    >
      <HourPicker
        hint="台北時間，只能選整點"
        label="開始時間"
        onChange={setStartsAt}
        initial={startsAt ?? serverNow()}
      />
      <HourPicker
        hint="這個整點起就不能再猜，下一輪可以從同一個整點開始"
        label="結束時間"
        onChange={setEndsAt}
        problem={timeProblem}
        initial={endsAt ?? serverNow()}
      />
      <div className="flex flex-col gap-1.5">
        <div className="grid grid-cols-3 gap-2">
          {POINTS.map(({ key: field, label }) => (
            <Field invalid={pointsProblem !== null} key={field}>
              <FieldLabel>{label}</FieldLabel>
              <NumberField.Root
                max={POINTS_MAX}
                min={1}
                onValueChange={(value) =>
                  setPoints({ ...points, [field]: value ?? Number.NaN })
                }
                value={Number.isNaN(points[field]) ? null : points[field]}
              >
                <NumberField.Input render={<Input />} />
              </NumberField.Root>
            </Field>
          ))}
        </div>
        {pointsProblem === null ? null : (
          <p className="text-sm text-destructive" role="alert">
            {pointsProblem}
          </p>
        )}
      </div>
    </FormModal>
  );
}
