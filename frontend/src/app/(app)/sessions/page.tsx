'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Plus, FolderSearch, Archive, Trash2, MoreVertical } from 'lucide-react';
import { getSessions, createSession, deleteSession, updateSession } from '@/lib/api/sessions';
import { cn, formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { Session } from '@/types';

export default function SessionsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [formData, setFormData] = useState({ name: '', app_name: '', app_version: '', apk_hash: '', android_ver: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => getSessions(1, 50),
  });

  const createMutation = useMutation({
    mutationFn: () => createSession(formData),
    onSuccess: (session) => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('Session created');
      setShowCreate(false);
      setFormData({ name: '', app_name: '', app_version: '', apk_hash: '', android_ver: '' });
      router.push(`/sessions/${session.id}`);
    },
    onError: () => toast.error('Failed to create session'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteSession(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('Session deleted');
    },
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => updateSession(id, { status: 'archived' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('Session archived');
    },
  });

  const sessions = data?.items || [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Sessions</h1>
          <p className="text-slate-400 mt-1 text-sm">Manage your analysis sessions</p>
        </div>
        <button
          id="create-session-btn"
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-navy-950 font-semibold text-sm transition-all duration-200 hover:shadow-lg hover:shadow-brand-500/25"
        >
          <Plus className="w-4 h-4" /> New Session
        </button>
      </div>

      {/* Create Dialog */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowCreate(false)}>
          <div className="glass-card p-6 w-full max-w-lg animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-200 mb-4">Create New Session</h2>
            <form
              onSubmit={(e) => { e.preventDefault(); createMutation.mutate(); }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Session Name *</label>
                <input className="w-full h-10 px-3 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500 transition-all" placeholder="e.g. WhatsApp v2.24.10 Analysis" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">App Name</label>
                  <input className="w-full h-10 px-3 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 transition-all" placeholder="WhatsApp" value={formData.app_name} onChange={(e) => setFormData({ ...formData, app_name: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Version</label>
                  <input className="w-full h-10 px-3 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 transition-all" placeholder="2.24.10" value={formData.app_version} onChange={(e) => setFormData({ ...formData, app_version: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">APK Hash</label>
                  <input className="w-full h-10 px-3 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500/50 transition-all" placeholder="sha256:..." value={formData.apk_hash} onChange={(e) => setFormData({ ...formData, apk_hash: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Android Version</label>
                  <input className="w-full h-10 px-3 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 transition-all" placeholder="14" value={formData.android_ver} onChange={(e) => setFormData({ ...formData, android_ver: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-slate-200 hover:bg-navy-700/50 transition-all">Cancel</button>
                <button type="submit" disabled={createMutation.isPending} className="px-4 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-navy-950 font-semibold text-sm transition-all disabled:opacity-50">
                  {createMutation.isPending ? 'Creating...' : 'Create Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sessions Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-card p-5 h-40 animate-pulse">
              <div className="h-4 bg-navy-700/50 rounded w-3/4 mb-3" />
              <div className="h-3 bg-navy-700/50 rounded w-1/2 mb-6" />
              <div className="h-3 bg-navy-700/50 rounded w-1/3" />
            </div>
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <FolderSearch className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-300 mb-2">No sessions yet</h3>
          <p className="text-sm text-slate-500 mb-4">Create your first session to start analyzing network traffic.</p>
          <button onClick={() => setShowCreate(true)} className="px-4 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-navy-950 font-semibold text-sm transition-all">
            <Plus className="w-4 h-4 inline mr-1" /> Create Session
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sessions.map((session, i) => (
            <div
              key={session.id}
              className="glass-card p-5 cursor-pointer group hover:border-brand-500/30 transition-all duration-300 animate-fade-in relative"
              style={{ animationDelay: `${i * 50}ms` }}
              onClick={() => router.push(`/sessions/${session.id}`)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-semibold text-slate-200 truncate group-hover:text-brand-400 transition-colors">{session.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{session.app_name || 'Unknown App'} {session.app_version && `v${session.app_version}`}</p>
                </div>
                <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium border', session.status === 'active' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' : 'text-slate-400 bg-slate-500/10 border-slate-500/30')}>
                  {session.status}
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-500 mb-3">
                <span>{session.request_count || 0} requests</span>
                <span>{session.finding_count || 0} findings</span>
              </div>
              <p className="text-xs text-slate-600">{formatDate(session.created_at)}</p>
              {/* Actions */}
              <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1" onClick={(e) => e.stopPropagation()}>
                <button onClick={() => archiveMutation.mutate(session.id)} className="p-1.5 rounded-md hover:bg-navy-700/70 text-slate-400 hover:text-amber-400 transition-all" title="Archive">
                  <Archive className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => { if (confirm('Delete this session?')) deleteMutation.mutate(session.id); }} className="p-1.5 rounded-md hover:bg-navy-700/70 text-slate-400 hover:text-red-400 transition-all" title="Delete">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
