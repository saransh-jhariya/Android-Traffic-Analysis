import { apiGet, apiPost, apiPatch, apiDelete, apiUpload } from './client';
import type { Session, SessionStats, PaginatedResponse } from '@/types';

export function getSessions(page = 1, pageSize = 50): Promise<PaginatedResponse<Session>> {
  return apiGet<PaginatedResponse<Session>>('/api/v1/sessions', { page, page_size: pageSize });
}

export function getSession(id: string): Promise<Session> {
  return apiGet<Session>(`/api/v1/sessions/${id}`);
}

export function createSession(data: {
  name: string;
  app_name?: string;
  app_version?: string;
  apk_hash?: string;
  android_ver?: string;
}): Promise<Session> {
  return apiPost<Session>('/api/v1/sessions', data);
}

export function updateSession(id: string, data: Partial<{ name: string; app_name: string; app_version: string; status: string }>): Promise<Session> {
  return apiPatch<Session>(`/api/v1/sessions/${id}`, data);
}

export function deleteSession(id: string): Promise<void> {
  return apiDelete(`/api/v1/sessions/${id}`);
}

export function importBurpXml(sessionId: string, file: File): Promise<{ task_id: string }> {
  return apiUpload<{ task_id: string }>(`/api/v1/sessions/${sessionId}/import`, file);
}

export function getSessionStats(id: string): Promise<SessionStats> {
  return apiGet<SessionStats>(`/api/v1/sessions/${id}/stats`);
}
