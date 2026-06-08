'use client';

import { Filter, X } from 'lucide-react';
import { useFilterStore } from '@/lib/store/filters';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'];
const TAGS = ['PII', 'Auth Token', 'Tracker', 'API Endpoint', 'Sensitive', 'Custom'];

export function RequestFilters() {
  const filters = useFilterStore();

  const activeCount = [
    filters.method,
    filters.host,
    filters.tag,
    filters.statusCode,
    filters.search,
    filters.isTracker,
  ].filter(Boolean).length;

  return (
    <div className="flex items-center gap-3 flex-shrink-0 flex-wrap">
      <div className="flex items-center gap-1.5 text-xs text-slate-400">
        <Filter className="w-3.5 h-3.5" />
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="w-4 h-4 rounded-full bg-brand-500 text-navy-950 text-[10px] font-bold flex items-center justify-center">
            {activeCount}
          </span>
        )}
      </div>

      <select
        value={filters.method || ''}
        onChange={(e) => filters.setFilter('method', e.target.value || null)}
        className="h-8 px-2 rounded-md bg-navy-900/80 border border-navy-600/40 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-brand-500/40 transition-all"
      >
        <option value="">All Methods</option>
        {METHODS.map((m) => (
          <option key={m} value={m}>{m}</option>
        ))}
      </select>

      <input
        type="text"
        placeholder="Host..."
        value={filters.host || ''}
        onChange={(e) => filters.setFilter('host', e.target.value || null)}
        className="h-8 w-36 px-2 rounded-md bg-navy-900/80 border border-navy-600/40 text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-brand-500/40 transition-all"
      />

      <select
        value={filters.tag || ''}
        onChange={(e) => filters.setFilter('tag', e.target.value || null)}
        className="h-8 px-2 rounded-md bg-navy-900/80 border border-navy-600/40 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-brand-500/40 transition-all"
      >
        <option value="">All Tags</option>
        {TAGS.map((t) => (
          <option key={t} value={t}>{t}</option>
        ))}
      </select>

      <input
        type="number"
        placeholder="Status"
        value={filters.statusCode || ''}
        onChange={(e) => filters.setFilter('statusCode', e.target.value ? Number(e.target.value) : null)}
        className="h-8 w-20 px-2 rounded-md bg-navy-900/80 border border-navy-600/40 text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-brand-500/40 transition-all"
      />

      <input
        type="text"
        placeholder="Search requests..."
        value={filters.search}
        onChange={(e) => filters.setFilter('search', e.target.value)}
        className="h-8 w-44 px-2 rounded-md bg-navy-900/80 border border-navy-600/40 text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-brand-500/40 transition-all"
      />

      <label className="flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer">
        <input
          type="checkbox"
          checked={filters.isTracker === true}
          onChange={(e) => filters.setFilter('isTracker', e.target.checked ? true : null)}
          className="w-3.5 h-3.5 rounded border-navy-600 bg-navy-900 text-brand-500 focus:ring-brand-500/50"
        />
        Trackers only
      </label>

      {activeCount > 0 && (
        <button
          onClick={filters.clearFilters}
          className="flex items-center gap-1 h-8 px-2 rounded-md text-xs text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
        >
          <X className="w-3 h-3" /> Clear
        </button>
      )}
    </div>
  );
}
