import { roundPhase } from "../../shared/rounds";
import type { RoundTime } from "../../shared/rounds";
import { useRoundTime } from "../lib/clock";
import { Badge } from "./ui/badge";

const PHASES = {
  closed: { color: "default", text: "已截止" },
  open: { color: "success", text: "開放中" },
  upcoming: { color: "warning", text: "還沒開始" },
} as const;

export function RoundStatus({ round }: { round: RoundTime }) {
  const { color, text } = PHASES[roundPhase(round, useRoundTime([round]))];
  return <Badge variant={color}>{text}</Badge>;
}
