import { Grip } from "@gravity-ui/icons";
import { Button, Table } from "@heroui/react";
import type { ReactNode } from "react";
import { useDragAndDrop } from "react-aria-components";

export interface Column<Row> {
  align?: "end" | "start";
  cell: (row: Row) => ReactNode;
  header: string;
  id: string;
  isRowHeader?: boolean;
}

/** Where a row was dropped. */
export interface Drop {
  id: string;
  position: "after" | "before";
  targetId: string;
}

/** A table of a list. It scrolls sideways where a phone is too narrow. */
export function ListTable<Row extends { id: string }>({
  className,
  columns,
  empty,
  hrefOf,
  label,
  nameOf,
  onMove,
  rows,
}: {
  /** How narrow it may get before it scrolls, as `min-w-*`. */
  className?: string;
  columns: readonly Column<Row>[];
  /** Instead of the rows, when there are none. */
  empty?: ReactNode;
  /** Makes a whole row a link. */
  hrefOf?: (row: Row) => string;
  label: string;
  /** Said while a row is moved. Needed with `onMove`. */
  nameOf?: (row: Row) => string;
  /** Lets rows be dragged, by mouse, finger or keyboard. */
  onMove?: (drop: Drop) => void;
  rows: readonly Row[];
}) {
  const textOf = (id: unknown) => {
    const row = rows.find((each) => each.id === id);
    return row ? (nameOf?.(row) ?? "") : "";
  };
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (keys) => [...keys].map((id) => ({ "text/plain": textOf(id) })),
    isDisabled: !onMove,
    onReorder: ({ keys, target }) => {
      const [id] = [...keys];
      if (id !== undefined && target.dropPosition !== "on") {
        onMove?.({
          id: String(id),
          position: target.dropPosition,
          targetId: String(target.key),
        });
      }
    },
  });

  return (
    <Table variant="secondary">
      <Table.ScrollContainer>
        <Table.Content
          aria-label={label}
          className={className}
          dragAndDropHooks={onMove ? dragAndDropHooks : undefined}
        >
          <Table.Header>
            {onMove ? (
              <Table.Column className="w-10" id="drag">
                <span className="sr-only">移動</span>
              </Table.Column>
            ) : null}
            {columns.map(({ align, header, id, isRowHeader }) => (
              <Table.Column
                className={`whitespace-nowrap ${align === "end" ? "text-end" : ""}`}
                id={id}
                isRowHeader={isRowHeader}
                key={id}
              >
                {header}
              </Table.Column>
            ))}
          </Table.Header>
          <Table.Body renderEmptyState={() => empty}>
            {rows.map((row) => (
              <Table.Row
                href={hrefOf?.(row)}
                id={row.id}
                key={row.id}
                textValue={nameOf?.(row)}
              >
                {onMove ? (
                  <Table.Cell>
                    <Button isIconOnly size="sm" slot="drag" variant="ghost">
                      <Grip />
                    </Button>
                  </Table.Cell>
                ) : null}
                {columns.map(({ align, cell, id }) => (
                  <Table.Cell
                    className={align === "end" ? "text-end" : undefined}
                    key={id}
                  >
                    {cell(row)}
                  </Table.Cell>
                ))}
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
