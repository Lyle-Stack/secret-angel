import { Chip } from "@heroui/react";

import { roundPhase } from "../../shared/rounds";
import type { RoundTime } from "../../shared/rounds";

const PHASES = {
  closed: { color: "default", text: "已截止" },
  open: { color: "success", text: "開放中" },
  upcoming: { color: "warning", text: "還沒開始" },
} as const;

export function RoundStatus({ now, round }: { now: number; round: RoundTime }) {
  const { color, text } = PHASES[roundPhase(round, now)];
  return (
    <Chip color={color} size="sm" variant="soft">
      {text}
    </Chip>
  );
}
