import { cn } from "cn";
import type { ReactNode } from "react";
import { useNavigate } from "react-router";

import { SortableRow, SortableRows } from "./sortable-rows";
import type { Drop } from "./sortable-rows";
import {
  Table,
  TableCell,
  TableHead,
  TableRow,
  TableRowHead,
} from "./ui/table";

export interface Column<Row> {
  align?: "end" | "start";
  cell: (row: Row) => ReactNode;
  /** For long text: it wraps, and takes the width that the others leave. */
  grows?: boolean;
  header: string;
  id: string;
  /** Read aloud only, where the cells speak for themselves. */
  isHeaderHidden?: boolean;
  isRowHeader?: boolean;
}

/**
 * A table of a list. Every column is as wide as its content, on one line; only
 * those that grow wrap. It scrolls sideways where a phone is too narrow.
 */
export function ListTable<Row extends { id: string }>({
  columns,
  empty,
  hrefOf,
  label,
  nameOf,
  onMove,
  rows,
}: {
  columns: readonly Column<Row>[];
  /** Instead of the rows, when there are none. */
  empty?: ReactNode;
  /** Where a press anywhere on a row leads. One cell holds the same link. */
  hrefOf?: (row: Row) => string;
  label: string;
  /** Said while a row is moved. Needed with `onMove`. */
  nameOf?: (row: Row) => string;
  /** Lets rows be dragged, by mouse, finger or keyboard. */
  onMove?: (drop: Drop) => void;
  rows: readonly Row[];
}) {
  const navigate = useNavigate();
  const hasGrowing = columns.some(({ grows }) => grows);
  const cellsOf = (row: Row) =>
    columns.map(({ align, cell, grows, id, isRowHeader }) => {
      const Cell = isRowHeader ? TableRowHead : TableCell;
      return (
        <Cell
          className={cn(
            align === "end" && "text-end",
            !grows && "whitespace-nowrap",
            !grows && hasGrowing && "w-px"
          )}
          key={id}
        >
          {grows ? (
            <div className="min-w-28 wrap-anywhere">{cell(row)}</div>
          ) : (
            cell(row)
          )}
        </Cell>
      );
    });

  const table = (
    <Table aria-label={label} className={hasGrowing ? undefined : "sm:w-fit"}>
      <thead>
        <TableRow className="last:border-b">
          {onMove ? (
            <TableHead className="w-10">
              <span className="sr-only">移動</span>
            </TableHead>
          ) : null}
          {columns.map(({ align, header, id, isHeaderHidden }) => (
            <TableHead
              className={align === "end" ? "text-end" : undefined}
              key={id}
            >
              {isHeaderHidden ? (
                <span className="sr-only">{header}</span>
              ) : (
                header
              )}
            </TableHead>
          ))}
        </TableRow>
      </thead>
      <tbody>
        {rows.length === 0 && empty ? (
          <tr>
            <td colSpan={columns.length}>{empty}</td>
          </tr>
        ) : null}
        {rows.map((row) =>
          onMove ? (
            <SortableRow id={row.id} key={row.id} name={nameOf?.(row) ?? ""}>
              {cellsOf(row)}
            </SortableRow>
          ) : (
            <TableRow
              className={hrefOf ? "cursor-pointer hover:bg-accent" : undefined}
              key={row.id}
              // For the mouse only: the keyboard has the link.
              onClick={(event) => {
                const { currentTarget, target } = event;
                if (
                  hrefOf &&
                  target instanceof Element &&
                  // What floats above the row is inside it for React.
                  currentTarget.contains(target) &&
                  !target.closest("a, button")
                ) {
                  void navigate(hrefOf(row));
                }
              }}
            >
              {cellsOf(row)}
            </TableRow>
          )
        )}
      </tbody>
    </Table>
  );
  return onMove ? (
    <SortableRows
      ids={rows.map(({ id }) => id)}
      nameOf={(id) => {
        const row = rows.find((each) => each.id === id);
        return row ? (nameOf?.(row) ?? "") : "";
      }}
      onMove={onMove}
    >
      {table}
    </SortableRows>
  ) : (
    table
  );
}
