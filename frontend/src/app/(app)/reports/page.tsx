'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FileText, Download, Loader2, File, Plus } from 'lucide-react';
import { getSessions } from '@/lib/api/sessions';
import { createReport, getReports, getDownloadUrl } from '@/lib/api/reports';
import { apiGet } from '@/lib/api/client';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { Session, Finding, Report } from '@/types';

export default function ReportsPage() {
  const queryClient = useQueryClient();
  const [selectedSession, setSelectedSession] = useState('');
  const [title, setTitle] = useState('');
  const [format, setFormat] = useState<'pdf' | 'markdown' | 'json'>('pdf');
  const [includeRequests, setIncludeRequests] = useState(true);

  const { data: sessionsData } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => getSessions(1, 100),
  });

  const { data: findings = [] } = useQuery({
    queryKey: ['session-findings', selectedSession],
    queryFn: () => apiGet<Finding[]>(`/api/v1/sessions/${selectedSession}/findings`),
    enabled: !!selectedSession,
  });

  const { data: reports = [], isLoading: reportsLoading } = useQuery({
    queryKey: ['reports', selectedSession],
    queryFn: () => getReports(selectedSession),
    enabled: !!selectedSession,
  });

  const generateMutation = useMutation({
    mutationFn: () =>
      createReport(selectedSession, {
        title: title || `TraffIQ Report — ${new Date().toLocaleDateString()}`,
        format,
        include_requests: includeRequests,
      }),
    onSuccess: () => {
      toast.success('Report generation started');
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      setTitle('');
    },
    onError: () => toast.error('Failed to generate report'),
  });

  const sessions = sessionsData?.items || [];
  const formats = [
    { value: 'pdf' as const, label: 'PDF', icon: '📄' },
    { value: 'markdown' as const, label: 'Markdown', icon: '📝' },
    { value: 'json' as const, label: 'JSON', icon: '{ }' },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Reports</h1>
        <p className="text-slate-400 mt-1 text-sm">Generate and download analysis reports</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Report Builder */}
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-slate-200 mb-5 flex items-center gap-2">
            <Plus className="w-5 h-5 text-brand-400" /> Generate Report
          </h2>

          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Session</label>
              <select value={selectedSession} onChange={(e) => setSelectedSession(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 transition-all">
                <option value="">Select a session...</option>
                {sessions.map((s: Session) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Title</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-navy-900 border border-navy-600 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50 transition-all" placeholder="Report title..." />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Format</label>
              <div className="flex gap-3">
                {formats.map((f) => (
                  <button key={f.value} onClick={() => setFormat(f.value)} className={`flex-1 p-3 rounded-lg border text-center text-sm font-medium transition-all duration-200 ${format === f.value ? 'bg-brand-500/10 border-brand-500/50 text-brand-400' : 'bg-navy-900/50 border-navy-600/40 text-slate-400 hover:border-navy-500'}`}>
                    <span className="block text-lg mb-1">{f.icon}</span>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={includeRequests} onChange={(e) => setIncludeRequests(e.target.checked)} className="w-4 h-4 rounded border-navy-600 bg-navy-900 text-brand-500 focus:ring-brand-500/50" />
              <span className="text-sm text-slate-300">Include full request evidence</span>
            </label>

            {selectedSession && findings.length > 0 && (
              <p className="text-xs text-slate-500">{findings.length} findings will be included</p>
            )}

            <button
              onClick={() => generateMutation.mutate()}
              disabled={!selectedSession || generateMutation.isPending}
              className="w-full h-10 rounded-lg bg-brand-500 hover:bg-brand-600 text-navy-950 font-semibold text-sm transition-all hover:shadow-lg hover:shadow-brand-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {generateMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</> : 'Generate Report'}
            </button>
          </div>
        </div>

        {/* Report History */}
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-slate-200 mb-5 flex items-center gap-2">
            <FileText className="w-5 h-5 text-brand-400" /> Report History
          </h2>

          {!selectedSession ? (
            <p className="text-sm text-slate-500 text-center py-8">Select a session to view reports</p>
          ) : reportsLoading ? (
            <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 bg-navy-700/30 rounded-lg animate-pulse" />)}</div>
          ) : reports.length === 0 ? (
            <div className="text-center py-8">
              <File className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <p className="text-sm text-slate-500">No reports generated yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((report: Report) => (
                <div key={report.id} className="flex items-center justify-between p-3 rounded-lg bg-navy-800/40 border border-navy-600/20 hover:border-navy-500/30 transition-all">
                  <div>
                    <p className="text-sm font-medium text-slate-200">{report.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-brand-500/10 text-brand-400 border border-brand-500/20 uppercase">{report.format}</span>
                      <span className="text-xs text-slate-500">{formatDate(report.created_at)}</span>
                    </div>
                  </div>
                  {report.download_url && (
                    <a href={getDownloadUrl(report.id)} className="p-2 rounded-lg hover:bg-brand-500/10 text-brand-400 transition-all" title="Download">
                      <Download className="w-4 h-4" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
