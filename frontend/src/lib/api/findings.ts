import { apiGet, apiPost, apiPatch, apiDelete } from './client';
import type { Finding } from '@/types';

export function getFindings(sessionId: string): Promise<Finding[]> {
  return apiGet<Finding[]>(`/api/v1/sessions/${sessionId}/findings`);
}

export function getFinding(findingId: string): Promise<Finding> {
  return apiGet<Finding>(`/api/v1/findings/${findingId}`);
}

export function createFinding(
  sessionId: string,
  data: { title: string; severity: string; description?: string; request_ids?: string[] },
): Promise<Finding> {
  return apiPost<Finding>(`/api/v1/sessions/${sessionId}/findings`, data);
}

export function updateFinding(
  findingId: string,
  data: Partial<{ title: string; severity: string; description: string; status: string }>,
): Promise<Finding> {
  return apiPatch<Finding>(`/api/v1/findings/${findingId}`, data);
}

export function deleteFinding(findingId: string): Promise<void> {
  return apiDelete(`/api/v1/findings/${findingId}`);
}

export function linkRequest(findingId: string, requestId: string): Promise<void> {
  return apiPost(`/api/v1/findings/${findingId}/requests`, { request_id: requestId });
}

export function unlinkRequest(findingId: string, requestId: string): Promise<void> {
  return apiDelete(`/api/v1/findings/${findingId}/requests/${requestId}`);
}
