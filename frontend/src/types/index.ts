/* ─── Core Entities ─── */

export interface User {
  id: string;
  username: string;
  created_at: string;
}

export interface Session {
  id: string;
  user_id: string;
  name: string;
  app_name?: string;
  app_version?: string;
  apk_hash?: string;
  android_ver?: string;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
  request_count?: number;
  finding_count?: number;
}

export interface HttpRequest {
  id: string;
  session_id: string;
  method: string;
  scheme?: string;
  host?: string;
  path?: string;
  query?: string;
  request_headers?: Record<string, string>;
  request_body?: string;
  status_code?: number;
  response_headers?: Record<string, string>;
  response_body?: string;
  content_type?: string;
  is_tls: boolean;
  tags: string[];
  notes?: string;
  is_tracker: boolean;
  tracker_name?: string;
  tracker_category?: string;
  captured_at?: string;
  created_at: string;
}

export interface Finding {
  id: string;
  session_id: string;
  title: string;
  severity: Severity;
  description?: string;
  status: 'open' | 'confirmed' | 'dismissed';
  created_at: string;
  updated_at: string;
  requests?: HttpRequest[];
}

export interface Report {
  id: string;
  session_id: string;
  title: string;
  format: 'pdf' | 'markdown' | 'json';
  file_path?: string;
  created_at: string;
  download_url?: string;
}

/* ─── Statistics ─── */

export interface SessionStats {
  total_requests: number;
  total_findings: number;
  tracker_count: number;
  tracker_percentage: number;
  top_hosts: { host: string; count: number }[];
  methods_breakdown: { method: string; count: number }[];
  status_codes_breakdown: { status_code: number; count: number }[];
}

/* ─── API Response ─── */

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

/* ─── Enums / Union Types ─── */

export type TagType =
  | 'PII'
  | 'Auth Token'
  | 'Tracker'
  | 'API Endpoint'
  | 'Sensitive'
  | 'Custom';

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

/* ─── API Auth Types ─── */

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

/* ─── Filter Types ─── */

export interface RequestFilters {
  method?: string;
  host?: string;
  tag?: string;
  status_code?: string;
  search?: string;
  is_tracker?: boolean;
}

/* ─── Form Types ─── */

export interface CreateSessionForm {
  name: string;
  app_name?: string;
  app_version?: string;
  apk_hash?: string;
  android_ver?: string;
}

export interface CreateFindingForm {
  title: string;
  severity: Severity;
  description?: string;
  request_ids: string[];
}

export interface CreateReportForm {
  session_id: string;
  title: string;
  format: 'pdf' | 'markdown' | 'json';
  finding_ids?: string[];
  include_requests?: boolean;
}
