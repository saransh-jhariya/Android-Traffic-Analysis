'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Copy, Check, Save } from 'lucide-react';
import { useState } from 'react';
import { getRequest, updateTags, updateNotes } from '@/lib/api/requests';
import { cn, methodColor, statusColor } from '@/lib/utils';
import type { TagType } from '@/types';

const TAG_OPTIONS: TagType[] = ['PII', 'Auth Token', 'Tracker', 'API Endpoint', 'Sensitive', 'Custom'];

export default function RequestDetailPage() {
  const { id, reqId } = useParams<{ id: string; reqId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'request' | 'response'>('request');
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);

  const { data: request, isLoading } = useQuery({
    queryKey: ['request', reqId],
    queryFn: () => getRequest(reqId),
    onSuccess: (data: any) => setNotes(data?.notes || ''),
  });

  const formatBody = (body?: string) => {
    if (!body) return 'Empty';
    try { return JSON.stringify(JSON.parse(body), null, 2); } catch { return body; }
  };

  if (isLoading || !request) {
    return <div className="flex items-center justify-center h-64"><div className="w-4 h-4 rounded-full bg-brand-500 animate-pulse-glow" /></div>;
  }

  const fullUrl = `${request.scheme || 'https'}://${request.host}${request.path}${request.query ? `?${request.query}` : ''}`;

  return (
    <div className="space-y-6 animate-fade-in">
      <button onClick={() => router.back()} className="flex items-center gap-2 text-sm text-slate-400 hover:text-brand-400 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to session
      </button>

      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <span className={cn('text-lg font-bold font-mono', methodColor(request.method))}>{request.method}</span>
          <span className={cn('text-lg font-bold font-mono', statusColor(request.status_code || undefined))}>{request.status_code || '—'}</span>
        </div>
        <div className="flex items-center gap-2 mb-6">
          <code className="text-sm font-mono text-slate-300 break-all flex-1">{fullUrl}</code>
          <button onClick={() => { navigator.clipboard.writeText(fullUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="p-1.5 rounded hover:bg-navy-700/50 text-slate-400 transition-all">
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-6">
          {(request.tags || []).map((tag: string) => (
            <span key={tag} className="px-2.5 py-1 rounded-full text-xs font-medium bg-brand-500/10 text-brand-400 border border-brand-500/20">{tag}</span>
          ))}
          {TAG_OPTIONS.filter((t) => !(request.tags || []).includes(t)).map((tag) => (
            <button key={tag} onClick={async () => { await updateTags(reqId, [...(request.tags || []), tag]); queryClient.invalidateQueries({ queryKey: ['request', reqId] }); }} className="px-2.5 py-1 rounded-full text-xs text-slate-500 border border-navy-600/50 hover:border-brand-500/50 hover:text-brand-400 transition-all">+ {tag}</button>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex border-b border-navy-600/20 mb-4">
          {(['request', 'response'] as const).map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={cn('px-4 py-2.5 text-sm font-medium transition-all border-b-2 capitalize', activeTab === tab ? 'text-brand-400 border-brand-500' : 'text-slate-500 border-transparent hover:text-slate-300')}>{tab}</button>
          ))}
        </div>

        {activeTab === 'request' && (
          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Request Headers</h4>
              <div className="bg-navy-900/50 rounded-lg p-4 space-y-1">
                {Object.entries(request.request_headers || {}).map(([k, v]) => (
                  <div key={k} className="flex gap-3 text-xs font-mono"><span className="text-brand-400 min-w-[160px]">{k}:</span><span className="text-slate-400 break-all">{v as string}</span></div>
                ))}
              </div>
            </div>
            {request.request_body && (
              <div>
                <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Request Body</h4>
                <pre className="text-xs font-mono text-slate-300 bg-navy-900/50 rounded-lg p-4 overflow-auto max-h-96 whitespace-pre-wrap break-all">{formatBody(request.request_body)}</pre>
              </div>
            )}
          </div>
        )}

        {activeTab === 'response' && (
          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Response Headers</h4>
              <div className="bg-navy-900/50 rounded-lg p-4 space-y-1">
                {Object.entries(request.response_headers || {}).map(([k, v]) => (
                  <div key={k} className="flex gap-3 text-xs font-mono"><span className="text-brand-400 min-w-[160px]">{k}:</span><span className="text-slate-400 break-all">{v as string}</span></div>
                ))}
              </div>
            </div>
            {request.response_body && (
              <div>
                <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Response Body</h4>
                <pre className="text-xs font-mono text-slate-300 bg-navy-900/50 rounded-lg p-4 overflow-auto max-h-96 whitespace-pre-wrap break-all">{formatBody(request.response_body)}</pre>
              </div>
            )}
          </div>
        )}

        {/* Notes */}
        <div className="mt-6 pt-4 border-t border-navy-600/20">
          <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Notes</h4>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full h-20 px-3 py-2 rounded-lg bg-navy-900 border border-navy-600 text-sm text-slate-300 font-mono placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500/50 resize-none transition-all" placeholder="Add notes..." />
          <button onClick={async () => { await updateNotes(reqId, notes); queryClient.invalidateQueries({ queryKey: ['request', reqId] }); }} className="mt-2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-500/20 text-brand-400 text-xs font-medium hover:bg-brand-500/30 transition-all"><Save className="w-3 h-3" /> Save</button>
        </div>
      </div>
    </div>
  );
}
