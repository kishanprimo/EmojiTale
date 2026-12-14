import { useRef } from "react";

interface Column {
  label: string;
  className?: string;
  width?: string;
}

interface TableHeaderProps {
  columns: Column[];
  showCheckbox?: boolean;
  isAllSelected?: boolean;
  isIndeterminate?: boolean;
  onSelectAll?: (checked: boolean) => void;
}

export default function TableHeader({
  columns,
  showCheckbox = true,
  isAllSelected = false,
  isIndeterminate = false,
  onSelectAll,
}: TableHeaderProps) {
  const checkboxRef = useRef<HTMLInputElement | null>(null);

  return (
    <thead>
      <tr>
        {showCheckbox && onSelectAll && (
          <th className="w-12">
            <input
              type="checkbox"
              className="mt-1 h-4.5 w-4.5 cursor-pointer rounded-md accent-[var(--color-ink)]"
              checked={isAllSelected}
              ref={(el) => {
                checkboxRef.current = el;
                if (el) {
                  el.indeterminate = isIndeterminate;
                }
              }}
              onChange={(e) => onSelectAll?.(e.target.checked)}
            />
          </th>
        )}
        {columns.map((col, idx) => (
          <th
            key={idx}
            className={`whitespace-nowrap ${col.className || ""}`}
            style={col.width ? { minWidth: col.width, width: col.width } : undefined}
          >
            {col.label}
          </th>
        ))}
      </tr>
    </thead>
  );
}