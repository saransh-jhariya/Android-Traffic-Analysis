import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Severity } from '@/types';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function severityColor(severity: Severity): string {
  const map: Record<Severity, string> = {
    critical: 'text-red-400 bg-red-400/10 border-red-400/30',
    high: 'text-orange-400 bg-orange-400/10 border-orange-400/30',
    medium: 'text-amber-400 bg-amber-400/10 border-amber-400/30',
    low: 'text-blue-400 bg-blue-400/10 border-blue-400/30',
    info: 'text-slate-400 bg-slate-400/10 border-slate-400/30',
  };
  return map[severity] ?? map.info;
}

export function severityDot(severity: Severity): string {
  const map: Record<Severity, string> = {
    critical: 'bg-red-400',
    high: 'bg-orange-400',
    medium: 'bg-amber-400',
    low: 'bg-blue-400',
    info: 'bg-slate-400',
  };
  return map[severity] ?? map.info;
}

export function methodColor(method: string): string {
  const map: Record<string, string> = {
    GET: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30',
    POST: 'text-amber-400 bg-amber-400/10 border-amber-400/30',
    PUT: 'text-blue-400 bg-blue-400/10 border-blue-400/30',
    DELETE: 'text-red-400 bg-red-400/10 border-red-400/30',
    PATCH: 'text-purple-400 bg-purple-400/10 border-purple-400/30',
    OPTIONS: 'text-slate-400 bg-slate-400/10 border-slate-400/30',
    HEAD: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/30',
  };
  return map[method.toUpperCase()] ?? 'text-slate-400 bg-slate-400/10 border-slate-400/30';
}

export function statusColor(code: number): string {
  if (code >= 200 && code < 300) return 'text-emerald-400';
  if (code >= 300 && code < 400) return 'text-amber-400';
  if (code >= 400 && code < 500) return 'text-orange-400';
  if (code >= 500) return 'text-red-400';
  return 'text-slate-400';
}

export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen) + '…';
}

export function formatJson(str: string): string {
  try {
    return JSON.stringify(JSON.parse(str), null, 2);
  } catch {
    return str;
  }
}

export function isJsonString(str: string): boolean {
  try {
    JSON.parse(str);
    return true;
  } catch {
    return false;
  }
}
