import { apiGet, apiPatch } from './client';
import type { HttpRequest, PaginatedResponse } from '@/types';

interface RequestQueryParams {
  method?: string | null;
  host?: string | null;
  tag?: string | null;
  status_code?: number | null;
  search?: string | null;
  is_tracker?: boolean | null;
  page?: number;
  page_size?: number;
}

export function getRequests(
  sessionId: string,
  params?: RequestQueryParams,
): Promise<PaginatedResponse<HttpRequest>> {
  const queryParams: Record<string, string | number | boolean | undefined> = {};
  if (params?.method) queryParams.method = params.method;
  if (params?.host) queryParams.host = params.host;
  if (params?.tag) queryParams.tag = params.tag;
  if (params?.status_code) queryParams.status_code = params.status_code;
  if (params?.search) queryParams.search = params.search;
  if (params?.is_tracker !== null && params?.is_tracker !== undefined) queryParams.is_tracker = params.is_tracker;
  if (params?.page) queryParams.page = params.page;
  if (params?.page_size) queryParams.page_size = params.page_size;

  return apiGet<PaginatedResponse<HttpRequest>>(
    `/api/v1/sessions/${sessionId}/requests`,
    queryParams,
  );
}

export function getRequest(requestId: string): Promise<HttpRequest> {
  return apiGet<HttpRequest>(`/api/v1/requests/${requestId}`);
}

export function updateTags(requestId: string, tags: string[]): Promise<HttpRequest> {
  return apiPatch<HttpRequest>(`/api/v1/requests/${requestId}/tags`, { tags });
}

export function updateNotes(requestId: string, notes: string): Promise<HttpRequest> {
  return apiPatch<HttpRequest>(`/api/v1/requests/${requestId}/notes`, { notes });
}
