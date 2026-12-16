import type { Doc } from "../../../convex/_generated/dataModel";
import { Badge } from "../../components/ui/badge";

const STATUS = {
  active: { color: "success", text: "進行中" },
  closed: { color: "destructive", text: "已關閉" },
  draft: { color: "warning", text: "準備中" },
  finished: { color: "default", text: "已結束" },
  reveal: { color: "primary", text: "揭曉中" },
} as const;

export function EventStatus({
  event: { isClosed, status },
}: {
  event: { isClosed: boolean; status: Doc<"events">["status"] };
}) {
  const { color, text } = STATUS[isClosed ? "closed" : status];
  return <Badge variant={color}>{text}</Badge>;
}
