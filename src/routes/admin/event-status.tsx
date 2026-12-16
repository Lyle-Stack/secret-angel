import { Chip } from "@heroui/react";

import type { Doc } from "../../../convex/_generated/dataModel";

const STATUS = {
  active: { color: "success", text: "進行中" },
  draft: { color: "warning", text: "準備中" },
  finished: { color: "default", text: "已結束" },
  reveal: { color: "accent", text: "揭曉中" },
} as const;

export function EventStatus({ status }: { status: Doc<"events">["status"] }) {
  const { color, text } = STATUS[status];
  return (
    <Chip color={color} size="sm" variant="soft">
      {text}
    </Chip>
  );
}
