'use client';

import { useState } from 'react';
import { X, Tag, Save, Copy, Check } from 'lucide-react';
import { cn, methodColor, statusColor } from '@/lib/utils';
import type { HttpRequest, TagType } from '@/types';

interface RequestDetailProps {
  request: HttpRequest;
  onClose: () => void;
  onTagsUpdate: (reqId: string, tags: string[]) => void;
  onNotesUpdate: (reqId: string, notes: string) => void;
}

const TAG_OPTIONS: TagType[] = ['PII', 'Auth Token', 'Tracker', 'API Endpoint', 'Sensitive', 'Custom'];

export function RequestDetail({ request, onClose, onTagsUpdate, onNotesUpdate }: RequestDetailProps) {
  const [activeTab, setActiveTab] = useState<'request' | 'response' | 'tags'>('request');
  const [notes, setNotes] = useState(request.notes || '');
  const [copied, setCopied] = useState(false);

  const tabs = [
    { id: 'request' as const, label: 'Request' },
    { id: 'response' as const, label: 'Response' },
    { id: 'tags' as const, label: 'Tags & Notes' },
  ];

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatBody = (body?: string) => {
    if (!body) return null;
    try {
      return JSON.stringify(JSON.parse(body), null, 2);
    } catch {
      return body;
    }
  };

  const renderHeaders = (headers?: Record<string, string>) => {
    if (!headers || Object.keys(headers).length === 0) {
      return <p className="text-xs text-slate-500 italic">No headers</p>;
    }
    return (
      <div className="space-y-1">
        {Object.entries(headers).map(([key, value]) => (
          <div key={key} className="flex gap-2 text-xs">
            <span className="text-brand-400 font-medium font-mono min-w-[120px] flex-shrink-0">{key}:</span>
            <span className="text-slate-400 font-mono break-all">{value}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="glass-card h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-navy-600/20 flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className={cn('text-sm font-bold font-mono', methodColor(request.method))}>
            {request.method}
          </span>
          <span className={cn('text-xs font-mono', statusColor(request.status_code || undefined))}>
            {request.status_code || '—'}
          </span>
          {request.is_tracker && (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-500/10 text-red-400 border border-red-500/20">
              Tracker
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-navy-700/50 text-slate-400 hover:text-slate-200 transition-all"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* URL */}
      <div className="px-4 py-2 border-b border-navy-600/10 flex-shrink-0">
        <div className="flex items-center gap-2">
          <p className="text-xs font-mono text-slate-400 truncate flex-1">
            {request.scheme || 'https'}://{request.host}{request.path}{request.query ? `?${request.query}` : ''}
          </p>
          <button
            onClick={() => copyToClipboard(`${request.scheme || 'https'}://${request.host}${request.path}${request.query ? `?${request.query}` : ''}`)}
            className="p-1 rounded hover:bg-navy-700/50 text-slate-500 hover:text-slate-300 transition-all"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-navy-600/20 flex-shrink-0">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'px-4 py-2.5 text-xs font-medium transition-all border-b-2',
              activeTab === tab.id
                ? 'text-brand-400 border-brand-500'
                : 'text-slate-500 border-transparent hover:text-slate-300'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-auto p-4">
        {activeTab === 'request' && (
          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Headers</h4>
              {renderHeaders(request.request_headers)}
            </div>
            {request.request_body && (
              <div>
                <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Body</h4>
                <pre className="text-xs font-mono text-slate-300 bg-navy-900/50 rounded-lg p-3 overflow-auto max-h-60 whitespace-pre-wrap break-all">
                  {formatBody(request.request_body)}
                </pre>
              </div>
            )}
          </div>
        )}

        {activeTab === 'response' && (
          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Status</h4>
              <span className={cn('text-lg font-bold font-mono', statusColor(request.status_code || undefined))}>
                {request.status_code || 'N/A'}
              </span>
              {request.content_type && (
                <span className="ml-2 text-xs text-slate-500">{request.content_type}</span>
              )}
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Headers</h4>
              {renderHeaders(request.response_headers)}
            </div>
            {request.response_body && (
              <div>
                <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Body</h4>
                <pre className="text-xs font-mono text-slate-300 bg-navy-900/50 rounded-lg p-3 overflow-auto max-h-60 whitespace-pre-wrap break-all">
                  {formatBody(request.response_body)}
                </pre>
              </div>
            )}
          </div>
        )}

        {activeTab === 'tags' && (
          <div className="space-y-5">
            <div>
              <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Tags</h4>
              <div className="flex flex-wrap gap-2 mb-3">
                {(request.tags || []).map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-brand-500/10 text-brand-400 border border-brand-500/20"
                  >
                    {tag}
                    <button
                      onClick={() => onTagsUpdate(request.id, request.tags.filter((t) => t !== tag))}
                      className="hover:text-red-400 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TAG_OPTIONS.filter((t) => !(request.tags || []).includes(t)).map((tag) => (
                  <button
                    key={tag}
                    onClick={() => onTagsUpdate(request.id, [...(request.tags || []), tag])}
                    className="px-2 py-1 rounded-full text-xs text-slate-500 border border-navy-600/50 hover:border-brand-500/50 hover:text-brand-400 transition-all"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-400 uppercase mb-2">Notes</h4>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full h-24 px-3 py-2 rounded-lg bg-navy-900 border border-navy-600 text-sm text-slate-300 font-mono placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500/50 resize-none transition-all"
                placeholder="Add notes about this request..."
              />
              <button
                onClick={() => onNotesUpdate(request.id, notes)}
                className="mt-2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-500/20 text-brand-400 text-xs font-medium hover:bg-brand-500/30 transition-all"
              >
                <Save className="w-3 h-3" /> Save Notes
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
