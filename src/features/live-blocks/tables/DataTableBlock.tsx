import React, { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Search,
  Download,
  Columns3,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  parseDataTableBlock,
  extractNumericValue,
  serializeDataTableToCsv,
  type DataTableSpec,
} from './tableDataParser';
import { useLiveBlockContext } from '../LiveBlockContext';
import { LiveBlockShell, LiveBlockSyntaxError } from '../LiveBlockShell';

interface DataTableBlockProps {
  rawSource?: string;
  specOverride?: DataTableSpec;
  headerAction?: React.ReactNode;
}

const STATUS_BADGE_MAP: Record<string, string> = {
  completed: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
  done: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
  active: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
  'in progress': 'bg-blue-500/12 text-blue-600 dark:text-blue-400',
  pending: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
  draft: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
  blocked: 'bg-red-500/12 text-red-600 dark:text-red-400',
  failed: 'bg-red-500/12 text-red-600 dark:text-red-400',
};

function renderCellContent(value: string, isNumeric: boolean): React.ReactNode {
  const badgeClass = STATUS_BADGE_MAP[value.trim().toLowerCase()];
  if (badgeClass) {
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${badgeClass}`}>
        {value}
      </span>
    );
  }
  if (isNumeric) {
    return <span className="font-mono tabular-nums">{value}</span>;
  }
  return value;
}

const DataTableInner: React.FC<{
  spec: DataTableSpec;
  headerAction?: React.ReactNode;
}> = ({ spec, headerAction }) => {
  const { theme } = useLiveBlockContext();
  const isDark = theme === 'dark';

  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [showColumnMenu, setShowColumnMenu] = useState(false);

  const columns = useMemo<Array<ColumnDef<Record<string, string>>>>(
    () =>
      spec.columns.map((col) => ({
        id: col.id,
        accessorKey: col.id,
        header: col.header,
        sortingFn: col.isNumeric
          ? (rowA, rowB, colId) => {
              const a = extractNumericValue(String(rowA.getValue(colId) ?? '')) ?? 0;
              const b = extractNumericValue(String(rowB.getValue(colId) ?? '')) ?? 0;
              return a - b;
            }
          : 'alphanumeric',
        cell: (info) => renderCellContent(String(info.getValue() ?? ''), col.isNumeric),
      })),
    [spec.columns]
  );

  const table = useReactTable({
    data: spec.rows,
    columns,
    state: {
      sorting,
      globalFilter,
      columnVisibility,
    },
    initialState: {
      pagination: {
        pageSize: spec.pageSize,
      },
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const filteredRows = table.getFilteredRowModel().rows;
  const hasAggregates =
    spec.aggregate !== 'none' && spec.columns.some((c) => c.isNumeric);

  const handleExportCsv = () => {
    const visibleCols = spec.columns.filter((c) => columnVisibility[c.id] !== false);
    const csv = serializeDataTableToCsv(
      visibleCols,
      filteredRows.map((r) => r.original)
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(spec.title || 'datatable').toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="my-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] overflow-hidden shadow-2xs transition-colors">
      {/* Toolbar */}
      <div className="px-3.5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--elevated)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h4 className="text-xs font-semibold truncate">
            {spec.title || 'Interactive Data Table'}
          </h4>
          <span className="text-[11px] font-mono opacity-60 tabular-nums">
            ({filteredRows.length} rows)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Search */}
          <div className="relative">
            <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
            <input
              type="text"
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Filter rows..."
              className="pl-6 pr-2 py-1 rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] placeholder:text-[var(--text-subtle)] text-[11px] w-36 sm:w-44 outline-none focus:border-[var(--border-strong)]"
            />
          </div>

          {/* Column Visibility */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColumnMenu((s) => !s)}
              className="px-2 py-1 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--subtle)] text-[11px] font-medium flex items-center gap-1 cursor-pointer"
              title="Toggle columns"
            >
              <Columns3 className="w-3 h-3" />
              <span>Cols</span>
            </button>
            {showColumnMenu ? (
              <div className="absolute right-0 mt-1 z-20 min-w-[160px] rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] p-2 shadow-lg text-xs">
                {table.getAllLeafColumns().map((col) => (
                  <label
                    key={col.id}
                    className="flex items-center gap-2 py-1 px-1.5 rounded hover:bg-[var(--subtle)] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={col.getIsVisible()}
                      onChange={col.getToggleVisibilityHandler()}
                      className="rounded cursor-pointer"
                    />
                    <span className="truncate">{String(col.columnDef.header)}</span>
                  </label>
                ))}
              </div>
            ) : null}
          </div>

          {/* Export CSV */}
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-2 py-1 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--subtle)] text-[11px] font-medium flex items-center gap-1 cursor-pointer"
            title="Export filtered rows to CSV"
          >
            <Download className="w-3 h-3" />
            <span>CSV</span>
          </button>

          {headerAction}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full w-full text-left text-xs border-collapse">
          <thead className="text-[11px] font-semibold uppercase tracking-wider bg-[var(--elevated)] text-[var(--muted)]">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-current/10">
                {hg.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      onClick={header.column.getToggleSortingHandler()}
                      className="px-3.5 py-2.5 cursor-pointer select-none whitespace-nowrap hover:bg-current/[0.04]"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>
                          {flexRender(header.column.columnDef.header, header.getContext())}
                        </span>
                        {sorted === 'asc' ? (
                          <ArrowUp className="w-3 h-3 opacity-80" />
                        ) : sorted === 'desc' ? (
                          <ArrowDown className="w-3 h-3 opacity-80" />
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-30" />
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y divide-current/10">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={table.getVisibleLeafColumns().length || 1}
                  className="px-4 py-6 text-center text-xs opacity-55"
                >
                  No matching rows found.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-current/[0.03] transition-colors">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3.5 py-2.5 whitespace-nowrap">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>

          {/* Numeric Aggregation Footer */}
          {hasAggregates && filteredRows.length > 0 ? (
            <tfoot>
              <tr className="border-t border-[var(--border)] bg-[var(--elevated)] text-[11px] font-mono font-semibold">
                {table.getVisibleLeafColumns().map((col, idx) => {
                  const meta = spec.columns.find((c) => c.id === col.id);
                  if (!meta?.isNumeric) {
                    return (
                      <td key={col.id} className="px-3.5 py-2 opacity-60">
                        {idx === 0 ? (spec.aggregate === 'avg' ? 'Avg' : 'Sum') : ''}
                      </td>
                    );
                  }
                  const nums = filteredRows
                    .map((r) => extractNumericValue(String(r.getValue(col.id) ?? '')))
                    .filter((n): n is number => n !== null);
                  const sum = nums.reduce((acc, n) => acc + n, 0);
                  const val = spec.aggregate === 'avg' && nums.length > 0 ? sum / nums.length : sum;
                  return (
                    <td key={col.id} className="px-3.5 py-2 tabular-nums">
                      {val.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>

      {/* Pagination Footer */}
      {table.getPageCount() > 1 ? (
        <div className="px-3.5 py-2 border-t border-[var(--border-subtle)] bg-[var(--elevated)] text-[var(--muted)] flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <span>Rows:</span>
            <select
              value={table.getState().pagination.pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
              className="px-1.5 py-0.5 rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-[11px]"
            >
              {[10, 25, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="tabular-nums">
              Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
            </span>
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="p-1 rounded border border-current/15 disabled:opacity-35 cursor-pointer"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="p-1 rounded border border-current/15 disabled:opacity-35 cursor-pointer"
              aria-label="Next page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export const DataTableBlock: React.FC<DataTableBlockProps> = ({
  rawSource,
  specOverride,
  headerAction,
}) => {
  if (specOverride) {
    return (
      <LiveBlockShell blockName="DataTable">
        <DataTableInner spec={specOverride} headerAction={headerAction} />
      </LiveBlockShell>
    );
  }

  const parsed = parseDataTableBlock(rawSource || '');
  if (!parsed.ok) {
    return (
      <LiveBlockSyntaxError
        blockName="DataTable"
        error={parsed.error}
        rawSource={rawSource}
      />
    );
  }

  return (
    <LiveBlockShell blockName="DataTable" rawSource={rawSource}>
      <DataTableInner spec={parsed.spec} headerAction={headerAction} />
    </LiveBlockShell>
  );
};
