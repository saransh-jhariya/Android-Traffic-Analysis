'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { AlertTriangle, Search, Filter } from 'lucide-react';
import { cn, severityColor, formatDate } from '@/lib/utils';
import { getSessions } from '@/lib/api/sessions';
import { apiGet, apiPatch, apiDelete } from '@/lib/api/client';
import toast from 'react-hot-toast';
import type { Finding, Severity } from '@/types';

export default function FindingsPage() {
  const queryClient = useQueryClient();
  const [severityFilter, setSeverityFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data: sessionsData } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => getSessions(1, 100),
  });

  // Fetch findings from all sessions
  const { data: allFindings = [], isLoading } = useQuery({
    queryKey: ['all-findings', sessionsData?.items?.map((s) => s.id)],
    queryFn: async () => {
      if (!sessionsData?.items?.length) return [];
      const results = await Promise.all(
        sessionsData.items.map((s) =>
          apiGet<Finding[]>(`/api/v1/sessions/${s.id}/findings`).catch(() => [])
        )
      );
      return results.flat();
    },
    enabled: !!sessionsData?.items?.length,
  });

  const filtered = allFindings.filter((f: Finding) => {
    if (severityFilter && f.severity !== severityFilter) return false;
    if (statusFilter && f.status !== statusFilter) return false;
    return true;
  });

  const updateStatus = async (finding: Finding, status: string) => {
    await apiPatch(`/api/v1/findings/${finding.id}`, { status });
    queryClient.invalidateQueries({ queryKey: ['all-findings'] });
    toast.success(`Finding ${status}`);
  };

  const severities: Severity[] = ['critical', 'high', 'medium', 'low', 'info'];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Findings</h1>
          <p className="text-slate-400 mt-1 text-sm">All findings across sessions</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <Filter className="w-4 h-4 text-slate-500" />
        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="h-8 px-2 rounded-md bg-navy-900/80 border border-navy-600/40 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-brand-500/40">
          <option value="">All Severities</option>
          {severities.map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 px-2 rounded-md bg-navy-900/80 border border-navy-600/40 text-xs text-slate-300 focus:outline-none focus:ring-1 focus:ring-brand-500/40">
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="confirmed">Confirmed</option>
          <option value="dismissed">Dismissed</option>
        </select>
      </div>

      {/* Findings list */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="glass-card p-5 h-24 animate-pulse"><div className="h-4 bg-navy-700/50 rounded w-1/3 mb-2" /><div className="h-3 bg-navy-700/50 rounded w-2/3" /></div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <AlertTriangle className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg text-slate-300 mb-1">No findings</h3>
          <p className="text-sm text-slate-500">Create findings from the session analysis workspace.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((finding: Finding, i: number) => (
            <div
              key={finding.id}
              className="glass-card p-5 hover:border-brand-500/20 transition-all duration-200 animate-fade-in cursor-pointer"
              style={{ animationDelay: `${i * 40}ms` }}
              onClick={() => setExpanded(expanded === finding.id ? null : finding.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className={cn('px-2.5 py-1 rounded-full text-xs font-semibold border capitalize', severityColor(finding.severity))}>
                    {finding.severity}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-200">{finding.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className={cn('px-2 py-0.5 rounded-full text-xs border', finding.status === 'open' ? 'text-amber-400 bg-amber-500/10 border-amber-500/30' : finding.status === 'confirmed' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' : 'text-slate-400 bg-slate-500/10 border-slate-500/30')}>
                    {finding.status}
                  </span>
                </div>
              </div>
              {finding.description && (
                <p className="text-xs text-slate-400 mt-2 line-clamp-2">{finding.description}</p>
              )}
              <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                <span>{finding.requests?.length || 0} linked requests</span>
                <span>{formatDate(finding.created_at)}</span>
              </div>

              {expanded === finding.id && (
                <div className="mt-4 pt-4 border-t border-navy-600/20 space-y-3 animate-fade-in">
                  {finding.description && <p className="text-sm text-slate-300">{finding.description}</p>}
                  <div className="flex gap-2">
                    <button onClick={(e) => { e.stopPropagation(); updateStatus(finding, 'confirmed'); }} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-all">Confirm</button>
                    <button onClick={(e) => { e.stopPropagation(); updateStatus(finding, 'dismissed'); }} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-500/20 text-slate-400 hover:bg-slate-500/30 transition-all">Dismiss</button>
                    <button onClick={async (e) => { e.stopPropagation(); await apiDelete(`/api/v1/findings/${finding.id}`); queryClient.invalidateQueries({ queryKey: ['all-findings'] }); toast.success('Finding deleted'); }} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-all">Delete</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
