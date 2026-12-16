import { Chip } from "@heroui/react";

import { roundPhase } from "../../shared/rounds";
import type { RoundTime } from "../../shared/rounds";
import { useNow } from "../lib/clock";

const PHASES = {
  closed: { color: "default", text: "已截止" },
  open: { color: "success", text: "開放中" },
  upcoming: { color: "warning", text: "還沒開始" },
} as const;

export function RoundStatus({ round }: { round: RoundTime }) {
  const now = useNow();
  const { color, text } = PHASES[roundPhase(round, now)];
  return (
    <Chip color={color} size="sm" variant="soft">
      {text}
    </Chip>
  );
}
