import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { Modifier } from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { ReactNode } from "react";

import { Button } from "./ui/button";
import { TableCell, TableRow } from "./ui/table";

/** Where a row was dropped. */
export interface Drop {
  id: string;
  position: "after" | "before";
  targetId: string;
}

const onlyUpAndDown: Modifier = ({ transform }) => ({ ...transform, x: 0 });

/** Around a table whose rows are `SortableRow`. */
export function SortableRows({
  children,
  ids,
  nameOf,
  onMove,
}: {
  children: ReactNode;
  ids: string[];
  /** Read aloud while a row moves. */
  nameOf: (id: string) => string;
  onMove: (drop: Drop) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );
  const placeOf = (id: number | string) => ids.indexOf(String(id)) + 1;
  return (
    <DndContext
      accessibility={{
        announcements: {
          onDragCancel: () => "已取消",
          onDragEnd: ({ over }) =>
            over ? `放在第 ${placeOf(over.id)} 位` : "沒有移動",
          onDragOver: ({ over }) =>
            over ? `第 ${placeOf(over.id)} 位` : undefined,
          onDragStart: ({ active }) => `拿起${nameOf(String(active.id))}`,
        },
        screenReaderInstructions: {
          draggable: "按空白鍵拿起，用上下鍵移動，再按空白鍵放下，Esc 取消",
        },
      }}
      collisionDetection={closestCenter}
      modifiers={[onlyUpAndDown]}
      onDragEnd={({ active, over }) => {
        if (over && over.id !== active.id) {
          onMove({
            id: String(active.id),
            position:
              placeOf(active.id) < placeOf(over.id) ? "after" : "before",
            targetId: String(over.id),
          });
        }
      }}
      sensors={sensors}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

export function SortableRow({
  children,
  id,
  name,
}: {
  children: ReactNode;
  id: string;
  name: string;
}) {
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id });
  return (
    <TableRow
      className={isDragging ? "relative z-10 bg-accent" : undefined}
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <TableCell>
        <Button
          {...attributes}
          {...listeners}
          aria-label={`移動 ${name}`}
          // Else a finger would scroll the page.
          className="cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
          ref={setActivatorNodeRef}
          size="icon"
          variant="ghost"
        >
          ⠿
        </Button>
      </TableCell>
      {children}
    </TableRow>
  );
}
