import type { ReactNode } from "react";
import { cn } from "@utils/cn";
import { ChevronUp, ChevronDown } from "lucide-react";

export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
  sortable?: boolean;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  loading?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  onSort?: (key: string) => void;
  selection?: {
    selectedKeys: Set<string>;
    onChange: (keys: Set<string>) => void;
    getKey: (row: T) => string;
  };
  actions?: {
    label: string;
    icon?: ReactNode;
    onClick: (row: T) => void;
    variant?: "default" | "danger" | "ghost";
    show?: (row: T) => boolean;
  }[];
}

const variantActionClasses: Record<string, string> = {
  default: "text-[hsl(var(--primary))] hover:bg-[hsl(var(--primary))/0.1]",
  danger: "text-[hsl(var(--destructive))] hover:bg-[hsl(var(--destructive))/0.1]",
  ghost: "text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--accent))]",
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  emptyTitle = "No records found",
  emptyDescription,
  loading,
  sortBy,
  sortOrder,
  onSort,
  selection,
  actions,
}: DataTableProps<T>) {
  const safeRows: T[] = Array.isArray(rows) ? rows : [];
  if (loading) {
    return (
      <div className="space-y-3 p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-10 animate-pulse rounded-lg bg-[hsl(var(--muted))]" />
        ))}
      </div>
    );
  }
  if (safeRows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--secondary))] px-6 py-12 text-center">
        <p className="text-sm font-medium text-[hsl(var(--foreground))]">
          {emptyTitle}
        </p>
        {emptyDescription ? (
          <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
            {emptyDescription}
          </p>
        ) : null}
      </div>
    );
  }
  const handleSort = (key: string) => {
    if (onSort) onSort(key);
  };
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-[hsl(var(--border))]">
        <thead className="bg-[hsl(var(--muted))]">
          <tr>
            {selection && (
              <th scope="col" className="px-4 py-3 w-12">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-[hsl(var(--border))] text-[hsl(var(--primary))] focus:ring-[hsl(var(--ring))]"
                  checked={safeRows.every((r) =>
                    r != null && selection.selectedKeys.has(selection.getKey(r)),
                  )}
                  onChange={() => {
                    if (
                      safeRows.every((r) =>
                        r != null && selection.selectedKeys.has(selection.getKey(r)),
                      )
                    ) {
                      selection.onChange(new Set());
                    } else {
                      selection.onChange(
                        new Set(
                          safeRows
                            .filter((r) => r != null)
                            .map(selection.getKey),
                        ),
                      );
                    }
                  }}
                />
              </th>
            )}
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={cn(
                  "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[hsl(var(--muted-foreground))]",
                  col.sortable &&
                    "cursor-pointer hover:bg-[hsl(var(--accent))] select-none",
                  col.headerClassName,
                )}
                onClick={() => col.sortable && handleSort(col.key)}
              >
                <div className="flex items-center gap-1">
                  {col.header}
                  {col.sortable && sortBy === col.key && (
                    <span className="text-[hsl(var(--muted-foreground))]">
                      {sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    </span>
                  )}
                </div>
              </th>
            ))}
            {actions && actions.length > 0 && (
              <th scope="col" className="px-4 py-3 text-right w-32">
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-[hsl(var(--border))] bg-[hsl(var(--card))]">
          {safeRows.map((row) => {
            if (row == null) return null;
            const key = rowKey(row);
            const isSelected = selection?.selectedKeys.has(
              selection.getKey(row),
            );
            return (
              <tr
                key={key}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "transition-colors",
                  onRowClick && "cursor-pointer hover:bg-[hsl(var(--accent))]",
                  isSelected && "bg-[hsl(var(--primary))/0.1]",
                )}
              >
                {selection && (
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-[hsl(var(--border))] text-[hsl(var(--primary))] focus:ring-[hsl(var(--ring))]"
                      checked={isSelected}
                      onChange={(e) => {
                        const newKeys = new Set(selection.selectedKeys);
                        if (e.target.checked)
                          newKeys.add(selection.getKey(row));
                        else newKeys.delete(selection.getKey(row));
                        selection.onChange(newKeys);
                      }}
                    />
                  </td>
                )}
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      "px-4 py-3.5 text-sm text-[hsl(var(--foreground))]",
                      col.className,
                    )}
                  >
                    {col.render(row)}
                  </td>
                ))}
                {actions && actions.length > 0 && (
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {actions
                        .filter((a) => !a.show || a.show(row))
                        .map((action, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              action.onClick(row);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors border border-transparent",
                              variantActionClasses[action.variant ?? "default"],
                            )}
                          >
                            {action.icon}
                            {action.label}
                          </button>
                        ))}
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
