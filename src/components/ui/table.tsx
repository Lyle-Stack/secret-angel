import { cn } from "cn";
import type { ComponentProps } from "react";

/** It scrolls sideways by itself where a phone is too narrow. */
export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    // `relative`, else text for screen readers only would escape the scrolling
    // and make the page wider.
    <div className="relative overflow-x-auto" data-slot="table-container">
      <table className={cn("w-full", className)} data-slot="table" {...props} />
    </div>
  );
}

export function TableRow({ className, ...props }: ComponentProps<"tr">) {
  return (
    <tr
      className={cn("border-b border-border last:border-0", className)}
      data-slot="table-row"
      {...props}
    />
  );
}

export function TableHead({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      className={cn(
        "px-2 py-2 text-start text-sm font-medium whitespace-nowrap text-muted-foreground",
        className
      )}
      data-slot="table-head"
      scope="col"
      {...props}
    />
  );
}

const CELL = "px-2 py-2 text-start align-middle font-normal";

export function TableCell({ className, ...props }: ComponentProps<"td">) {
  return (
    <td className={cn(CELL, className)} data-slot="table-cell" {...props} />
  );
}

/** The cell that says whose row it is. */
export function TableRowHead({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      className={cn(CELL, className)}
      data-slot="table-row-head"
      scope="row"
      {...props}
    />
  );
}
