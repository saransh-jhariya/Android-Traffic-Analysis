'use client';

import { useQuery } from '@tanstack/react-query';
import {
  FolderSearch,
  Globe,
  AlertTriangle,
  ShieldAlert,
  ArrowRight,
  Activity,
} from 'lucide-react';
import Link from 'next/link';
import { getSessions } from '@/lib/api/sessions';
import { cn, formatDate } from '@/lib/utils';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const severityData = [
  { name: 'Critical', value: 0, color: '#f87171' },
  { name: 'High', value: 0, color: '#fb923c' },
  { name: 'Medium', value: 0, color: '#fbbf24' },
  { name: 'Low', value: 0, color: '#60a5fa' },
  { name: 'Info', value: 0, color: '#94a3b8' },
];

const trackerCategories = [
  { name: 'Analytics', value: 35, color: '#00d4ff' },
  { name: 'Ads', value: 28, color: '#f59e0b' },
  { name: 'Social', value: 15, color: '#8b5cf6' },
  { name: 'Crash Reporting', value: 12, color: '#10b981' },
  { name: 'Push', value: 10, color: '#f87171' },
];

export default function DashboardPage() {
  const { data: sessionsData, isLoading } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => getSessions(1, 5),
  });

  const sessions = sessionsData?.items || [];
  const totalSessions = sessionsData?.total || 0;
  const totalRequests = sessions.reduce((sum, s) => sum + (s.request_count || 0), 0);
  const totalFindings = sessions.reduce((sum, s) => sum + (s.finding_count || 0), 0);

  const stats = [
    {
      label: 'Total Sessions',
      value: totalSessions,
      icon: FolderSearch,
      color: 'text-brand-500',
      bgColor: 'bg-brand-500/10',
    },
    {
      label: 'Total Requests',
      value: totalRequests,
      icon: Globe,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
    },
    {
      label: 'Active Findings',
      value: totalFindings,
      icon: AlertTriangle,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
    },
    {
      label: 'Tracker Rate',
      value: '—',
      icon: ShieldAlert,
      color: 'text-red-400',
      bgColor: 'bg-red-500/10',
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Dashboard</h1>
        <p className="text-slate-400 mt-1">
          Welcome back —{' '}
          {new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          })}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className="glass-card p-5 hover:border-brand-500/30 transition-all duration-300 animate-fade-in"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-400 mb-1">{stat.label}</p>
                <p className="text-3xl font-bold text-slate-100">
                  {isLoading ? (
                    <span className="inline-block w-16 h-8 bg-navy-700/50 rounded animate-pulse" />
                  ) : (
                    stat.value
                  )}
                </p>
              </div>
              <div className={cn('p-2.5 rounded-xl', stat.bgColor)}>
                <stat.icon className={cn('w-5 h-5', stat.color)} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts + Recent Sessions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tracker Breakdown */}
        <div className="glass-card p-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-brand-400" />
            Tracker Categories
          </h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={trackerCategories}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {trackerCategories.map((entry, index) => (
                    <Cell key={index} fill={entry.color} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: '#141b2d',
                    border: '1px solid rgba(0,212,255,0.2)',
                    borderRadius: '8px',
                    color: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-3">
            {trackerCategories.map((cat) => (
              <div key={cat.name} className="flex items-center gap-2 text-xs text-slate-400">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                {cat.name}
              </div>
            ))}
          </div>
        </div>

        {/* Findings by Severity */}
        <div className="glass-card p-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Findings by Severity
          </h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityData}>
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                />
                <Tooltip
                  contentStyle={{
                    background: '#141b2d',
                    border: '1px solid rgba(0,212,255,0.2)',
                    borderRadius: '8px',
                    color: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {severityData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Sessions */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-300">
              Recent Sessions
            </h3>
            <Link
              href="/sessions"
              className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 transition-colors"
            >
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-3">
            {isLoading
              ? Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-16 bg-navy-700/30 rounded-lg animate-pulse"
                  />
                ))
              : sessions.length === 0
              ? (
                <div className="text-center py-8">
                  <FolderSearch className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">No sessions yet</p>
                  <Link
                    href="/sessions"
                    className="text-xs text-brand-400 hover:text-brand-300 mt-1 inline-block"
                  >
                    Create your first session
                  </Link>
                </div>
              )
              : sessions.map((session) => (
                <Link
                  key={session.id}
                  href={`/sessions/${session.id}`}
                  className="block p-3 rounded-lg bg-navy-800/40 hover:bg-navy-700/50 border border-transparent hover:border-navy-600/30 transition-all duration-200"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-200">
                        {session.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {session.app_name || 'No app'} •{' '}
                        {formatDate(session.created_at)}
                      </p>
                    </div>
                    <div className="text-right text-xs text-slate-500">
                      <p>{session.request_count || 0} requests</p>
                      <p>{session.finding_count || 0} findings</p>
                    </div>
                  </div>
                </Link>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
