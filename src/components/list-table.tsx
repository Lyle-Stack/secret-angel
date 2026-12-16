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
  header: string;
  id: string;
  isRowHeader?: boolean;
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
  const cellsOf = (row: Row) =>
    columns.map(({ align, cell, id, isRowHeader }) => {
      const Cell = isRowHeader ? TableRowHead : TableCell;
      return (
        <Cell className={align === "end" ? "text-end" : undefined} key={id}>
          {cell(row)}
        </Cell>
      );
    });

  const table = (
    <Table aria-label={label} className={className}>
      <thead>
        <TableRow className="last:border-b">
          {onMove ? (
            <TableHead className="w-10">
              <span className="sr-only">移動</span>
            </TableHead>
          ) : null}
          {columns.map(({ align, header, id }) => (
            <TableHead
              className={align === "end" ? "text-end" : undefined}
              key={id}
            >
              {header}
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
