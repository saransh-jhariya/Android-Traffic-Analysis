import { apiGet, apiPost } from './client';
import type { Report } from '@/types';

const API_BASE_URL =
  typeof window !== 'undefined'
    ? (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000')
    : 'http://localhost:8000';

export function getReports(sessionId: string): Promise<Report[]> {
  return apiGet<Report[]>(`/api/v1/sessions/${sessionId}/reports`);
}

export function createReport(
  sessionId: string,
  data: { title: string; format: string; finding_ids?: string[]; include_requests?: boolean },
): Promise<Report> {
  return apiPost<Report>(`/api/v1/sessions/${sessionId}/reports`, data);
}

export function getDownloadUrl(reportId: string): string {
  const token = typeof window !== 'undefined' ? localStorage.getItem('traffiq_token') : '';
  return `${API_BASE_URL}/api/v1/reports/${reportId}/download?token=${token}`;
}
