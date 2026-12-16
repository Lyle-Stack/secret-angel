import { Chip } from "@heroui/react";

import type { Doc } from "../../../convex/_generated/dataModel";

const STATUS = {
  active: { color: "success", text: "進行中" },
  closed: { color: "danger", text: "已關閉" },
  draft: { color: "warning", text: "準備中" },
  finished: { color: "default", text: "已結束" },
  reveal: { color: "accent", text: "揭曉中" },
} as const;

export function EventStatus({
  event: { isClosed, status },
}: {
  event: { isClosed: boolean; status: Doc<"events">["status"] };
}) {
  const { color, text } = STATUS[isClosed ? "closed" : status];
  return (
    <Chip color={color} size="sm" variant="soft">
      {text}
    </Chip>
  );
}
