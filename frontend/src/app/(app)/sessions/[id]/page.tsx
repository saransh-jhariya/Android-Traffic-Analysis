'use client';

import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useDropzone } from 'react-dropzone';
import {
  Upload, X, Filter, Search, Shield, Tag, FileWarning, Plus, Loader2, ChevronDown,
} from 'lucide-react';
import { getSession, importBurpXml, getSessionStats } from '@/lib/api/sessions';
import { getRequests, updateTags, updateNotes } from '@/lib/api/requests';
import { createFinding } from '@/lib/api/findings';
import { cn, methodColor, statusColor, formatDate } from '@/lib/utils';
import { useFilterStore } from '@/lib/store/filters';
import { RequestTable } from '@/components/requests/request-table';
import { RequestDetail } from '@/components/requests/request-detail';
import { RequestFilters } from '@/components/requests/request-filters';
import toast from 'react-hot-toast';
import type { HttpRequest } from '@/types';

export default function SessionWorkspace() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [selectedRequest, setSelectedRequest] = useState<HttpRequest | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [showFindingForm, setShowFindingForm] = useState(false);
  const [findingTitle, setFindingTitle] = useState('');
  const [findingSeverity, setFindingSeverity] = useState('medium');
  const [findingDesc, setFindingDesc] = useState('');
  const filters = useFilterStore();

  const { data: session } = useQuery({
    queryKey: ['session', id],
    queryFn: () => getSession(id),
  });

  const { data: stats } = useQuery({
    queryKey: ['session-stats', id],
    queryFn: () => getSessionStats(id),
  });

  const { data: requestsData, isLoading: requestsLoading } = useQuery({
    queryKey: ['requests', id, filters.method, filters.host, filters.tag, filters.statusCode, filters.search, filters.isTracker],
    queryFn: () =>
      getRequests(id, {
        method: filters.method,
        host: filters.host,
        tag: filters.tag,
        status_code: filters.statusCode,
        search: filters.search,
        is_tracker: filters.isTracker,
        page: 1,
        page_size: 500,
      }),
  });

  const importMutation = useMutation({
    mutationFn: (file: File) => importBurpXml(id, file),
    onSuccess: () => {
      toast.success('Import started — processing in background');
      setShowImport(false);
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['requests', id] });
        queryClient.invalidateQueries({ queryKey: ['session', id] });
        queryClient.invalidateQueries({ queryKey: ['session-stats', id] });
      }, 3000);
    },
    onError: () => toast.error('Import failed'),
  });

  const findingMutation = useMutation({
    mutationFn: () =>
      createFinding(id, {
        title: findingTitle,
        severity: findingSeverity,
        description: findingDesc,
        request_ids: filters.selectedRequestIds,
      }),
    onSuccess: () => {
      toast.success('Finding created');
      setShowFindingForm(false);
      setFindingTitle('');
      setFindingDesc('');
      filters.clearSelection();
      queryClient.invalidateQueries({ queryKey: ['session', id] });
    },
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles[0]) {
      importMutation.mutate(acceptedFiles[0]);
    }
  }, [importMutation]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/xml': ['.xml'] },
    maxFiles: 1,
    maxSize: 100 * 1024 * 1024,
  });

  const requests = requestsData?.items || [];

  const handleTagsUpdate = async (reqId: string, tags: string[]) => {
    await updateTags(reqId, tags);
    queryClient.invalidateQueries({ queryKey: ['requests', id] });
    if (selectedRequest?.id === reqId) {
      setSelectedRequest({ ...selectedRequest, tags });
    }
  };

  const handleNotesUpdate = async (reqId: string, notes: string) => {
    await updateNotes(reqId, notes);
    queryClient.invalidateQueries({ queryKey: ['requests', id] });
  };

  return (
    <div className="h-[calc(100vh-7rem)] flex flex-col animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div>
          <h1 className="text-xl font-bold text-slate-100">
            {session?.name || 'Loading...'}
          </h1>
          <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
            {session?.app_name && <span className="px-2 py-0.5 rounded-full bg-navy-800 border border-navy-600/30">{session.app_name} {session.app_version && `v${session.app_version}`}</span>}
            {session?.android_ver && <span className="px-2 py-0.5 rounded-full bg-navy-800 border border-navy-600/30">Android {session.android_ver}</span>}
            {session?.status && <span className={cn('px-2 py-0.5 rounded-full border', session.status === 'active' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' : 'text-slate-400 bg-slate-500/10 border-slate-500/30')}>{session.status}</span>}
          </div>
        </div>
        <button
          id="import-btn"
          onClick={() => setShowImport(!showImport)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-navy-950 font-semibold text-sm transition-all hover:shadow-lg hover:shadow-brand-500/25"
        >
          <Upload className="w-4 h-4" /> Import Burp XML
        </button>
      </div>

      {/* Stats bar */}
      {stats && (
        <div className="flex items-center gap-6 mb-4 text-xs text-slate-400 flex-shrink-0">
          <span><strong className="text-slate-200">{stats.total_requests}</strong> requests</span>
          <span><strong className="text-slate-200">{stats.total_findings}</strong> findings</span>
          <span><strong className="text-slate-200">{stats.tracker_count}</strong> trackers ({stats.tracker_percentage?.toFixed(1)}%)</span>
          {stats.top_hosts?.slice(0, 3).map((h: any) => (
            <span key={h.host} className="px-2 py-0.5 rounded bg-navy-800/50 font-mono">{h.host} ({h.count})</span>
          ))}
        </div>
      )}

      {/* Import zone */}
      {showImport && (
        <div className="mb-4 flex-shrink-0 animate-fade-in">
          <div
            {...getRootProps()}
            className={cn(
              'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200',
              isDragActive
                ? 'border-brand-500 bg-brand-500/5'
                : 'border-navy-600/50 hover:border-brand-500/50 hover:bg-navy-800/30'
            )}
          >
            <input {...getInputProps()} />
            {importMutation.isPending ? (
              <div className="flex items-center justify-center gap-3">
                <Loader2 className="w-6 h-6 text-brand-500 animate-spin" />
                <span className="text-slate-300">Processing import...</span>
              </div>
            ) : (
              <>
                <Upload className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                <p className="text-sm text-slate-300 mb-1">Drop Burp Suite XML file here or click to browse</p>
                <p className="text-xs text-slate-500">Accepts .xml files up to 100MB</p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Filters */}
      <RequestFilters />

      {/* Split panel */}
      <div className="flex gap-4 flex-1 min-h-0 mt-4">
        {/* Request table */}
        <div className={cn('flex-1 min-w-0 transition-all duration-300', selectedRequest ? 'max-w-[60%]' : 'max-w-full')}>
          <RequestTable
            data={requests}
            isLoading={requestsLoading}
            onRowClick={(req) => setSelectedRequest(req)}
            selectedId={selectedRequest?.id}
          />
        </div>

        {/* Detail panel */}
        {selectedRequest && (
          <div className="w-[400px] flex-shrink-0 animate-slide-in">
            <RequestDetail
              request={selectedRequest}
              onClose={() => setSelectedRequest(null)}
              onTagsUpdate={handleTagsUpdate}
              onNotesUpdate={handleNotesUpdate}
            />
          </div>
        )}
      </div>

      {/* Bottom action bar */}
      {filters.selectedRequestIds.length > 0 && (
        <div className="flex-shrink-0 mt-3 p-3 glass-card flex items-center justify-between animate-fade-in">
          <span className="text-sm text-slate-300">
            <strong className="text-brand-400">{filters.selectedRequestIds.length}</strong> requests selected
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setShowFindingForm(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-400 text-sm font-medium hover:bg-amber-500/30 transition-all"
            >
              <FileWarning className="w-3.5 h-3.5" /> Create Finding
            </button>
            <button
              onClick={() => filters.clearSelection()}
              className="px-3 py-1.5 rounded-lg text-sm text-slate-400 hover:text-slate-200 hover:bg-navy-700/50 transition-all"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Finding creation modal */}
      {showFindingForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowFindingForm(false)}>
          <div className="glass-card p-6 w-full max-w-lg animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-200 mb-4">Create Finding</h2>
            <form onSubmit={(e) => { e.preventDefault(); findingMutation.mutate(); }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Title *</label>
                <input className="w-full h-10 px-3 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 transition-all" value={findingTitle} onChange={(e) => setFindingTitle(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Severity</label>
                <select className="w-full h-10 px-3 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50" value={findingSeverity} onChange={(e) => setFindingSeverity(e.target.value)}>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                  <option value="info">Info</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Description</label>
                <textarea className="w-full h-24 px-3 py-2 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 resize-none transition-all" value={findingDesc} onChange={(e) => setFindingDesc(e.target.value)} />
              </div>
              <p className="text-xs text-slate-500">{filters.selectedRequestIds.length} requests will be linked to this finding.</p>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowFindingForm(false)} className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-slate-200 hover:bg-navy-700/50 transition-all">Cancel</button>
                <button type="submit" disabled={findingMutation.isPending} className="px-4 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-navy-950 font-semibold text-sm transition-all disabled:opacity-50">Create Finding</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
