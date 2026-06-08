'use client';

import { useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortingRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { useState } from 'react';
import { Shield, ArrowUpDown } from 'lucide-react';
import { cn, methodColor, statusColor } from '@/lib/utils';
import { useFilterStore } from '@/lib/store/filters';
import type { HttpRequest } from '@/types';

interface RequestTableProps {
  data: HttpRequest[];
  isLoading: boolean;
  onRowClick: (request: HttpRequest) => void;
  selectedId?: string;
}

export function RequestTable({ data, isLoading, onRowClick, selectedId }: RequestTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const { selectedRequestIds, toggleRequestSelection } = useFilterStore();

  const columns = useMemo<ColumnDef<HttpRequest>[]>(
    () => [
      {
        id: 'select',
        header: () => null,
        cell: ({ row }) => (
          <input
            type="checkbox"
            checked={selectedRequestIds.includes(row.original.id)}
            onChange={(e) => {
              e.stopPropagation();
              toggleRequestSelection(row.original.id);
            }}
            className="w-4 h-4 rounded border-navy-600 bg-navy-900 text-brand-500 focus:ring-brand-500/50 cursor-pointer"
          />
        ),
        size: 40,
      },
      {
        accessorKey: 'method',
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 text-xs font-semibold"
            onClick={() => column.toggleSorting()}
          >
            Method <ArrowUpDown className="w-3 h-3" />
          </button>
        ),
        cell: ({ getValue }) => {
          const method = getValue<string>();
          return (
            <span
              className={cn(
                'inline-block px-2 py-0.5 rounded text-xs font-bold font-mono',
                methodColor(method)
              )}
            >
              {method}
            </span>
          );
        },
        size: 80,
      },
      {
        accessorKey: 'status_code',
        header: 'Status',
        cell: ({ getValue }) => {
          const code = getValue<number | null>();
          return (
            <span className={cn('text-xs font-mono font-semibold', statusColor(code || undefined))}>
              {code || '—'}
            </span>
          );
        },
        size: 60,
      },
      {
        accessorKey: 'host',
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 text-xs font-semibold"
            onClick={() => column.toggleSorting()}
          >
            Host <ArrowUpDown className="w-3 h-3" />
          </button>
        ),
        cell: ({ getValue }) => (
          <span className="text-xs font-mono text-slate-300 truncate block max-w-[200px]">
            {getValue<string>() || '—'}
          </span>
        ),
        size: 200,
      },
      {
        accessorKey: 'path',
        header: 'Path',
        cell: ({ getValue }) => (
          <span className="text-xs font-mono text-slate-400 truncate block max-w-[250px]">
            {getValue<string>() || '/'}
          </span>
        ),
        size: 250,
      },
      {
        accessorKey: 'tags',
        header: 'Tags',
        cell: ({ getValue }) => {
          const tags = getValue<string[]>() || [];
          if (tags.length === 0) return null;
          return (
            <div className="flex gap-1 flex-wrap">
              {tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-brand-500/10 text-brand-400 border border-brand-500/20"
                >
                  {tag}
                </span>
              ))}
              {tags.length > 2 && (
                <span className="text-[10px] text-slate-500">+{tags.length - 2}</span>
              )}
            </div>
          );
        },
        size: 140,
      },
      {
        accessorKey: 'is_tracker',
        header: () => <Shield className="w-3.5 h-3.5 text-slate-500" />,
        cell: ({ getValue, row }) => {
          if (!getValue<boolean>()) return null;
          return (
            <div className="flex items-center gap-1" title={row.original.tracker_name || 'Tracker'}>
              <Shield className="w-3.5 h-3.5 text-red-400" />
            </div>
          );
        },
        size: 40,
      },
    ],
    [selectedRequestIds, toggleRequestSelection]
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortingRowModel: getSortingRowModel(),
  });

  if (isLoading) {
    return (
      <div className="glass-card overflow-hidden h-full">
        <div className="p-4 space-y-2">
          {Array.from({ length: 15 }).map((_, i) => (
            <div key={i} className="h-8 bg-navy-700/30 rounded animate-pulse" style={{ animationDelay: `${i * 50}ms` }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden h-full flex flex-col">
      <div className="overflow-auto flex-1">
        <table className="w-full">
          <thead className="sticky top-0 z-10">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="bg-navy-900/90 backdrop-blur border-b border-navy-600/30">
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-3 py-2.5 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider"
                    style={{ width: header.getSize() }}
                  >
                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-16 text-sm text-slate-500">
                  No requests found. Import a Burp XML file to get started.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onRowClick(row.original)}
                  className={cn(
                    'border-b border-navy-700/20 cursor-pointer transition-all duration-150',
                    row.original.id === selectedId
                      ? 'bg-brand-500/5 border-l-2 border-l-brand-500'
                      : 'hover:bg-navy-800/40'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3 py-2" style={{ width: cell.column.getSize() }}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="px-3 py-2 border-t border-navy-600/20 text-xs text-slate-500 flex-shrink-0">
        {data.length} requests
      </div>
    </div>
  );
}
