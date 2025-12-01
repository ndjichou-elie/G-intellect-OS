// apps/web/lib/api.ts

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// ---------- Types ----------

export interface TokenResponse {
  access_token: string;
  token_type: "bearer";
}

export interface MeResponse {
  id: number;
  email: string;
  role?: string;
  is_active?: boolean;
  created_at?: string | null;
  last_login_at?: string | null;
}

export interface FileRecord {
  id: number;
  filename: string;
  snippet?: string | null;
  created_at: string;
}

export interface WorkflowStepResult {
  step: string;
  status: string;
  detail?: string | null;
}

export interface WorkflowRunResponse {
  workflow: string;
  file_id: number;
  result: any;
  steps: WorkflowStepResult[];
}

export interface ActivityItem {
  id: number;
  actor_id: number;
  action: string;
  target_type?: string | null;
  target_id?: number | null;
  summary?: string | null;
  created_at: string;
  // optional extra info returned by ActivityOut in the backend
  actor_email?: string | null;
}

// 🔹 Admin user type (from /admin/users)
export interface AdminUser {
  id: number;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
}

// 🔹 ELie search types
export interface SearchHit {
  id: number;
  title: string;
  snippet: string;
  source_type: string;
  source_id?: number | null;
  tags?: string | null;
  created_at: string;
  score: number;
  // optional URL for web results
  url?: string | null;
}

export interface SearchResponse {
  query: string;
  hits: SearchHit[];
}

// ---------- Chat / G-Intellect ----------

export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ChatApiResponse {
  messages: ChatMessage[];
  model: string;
}

// ---------- Medical types ----------

export interface MedicalArticle {
  title: string;
  summary: string;
  source?: string | null;
  link?: string | null;
  level_of_evidence?: string | null;
}

export interface MedicalSearchResponse {
  query: string;
  articles: MedicalArticle[];
  raw_text?: string | null;
}

export interface MedicalCaseInput {
  age?: number | null;
  sex?: string | null;
  chief_complaint: string;
  history?: string | null;
  medications?: string | null;
  allergies?: string | null;
  vitals?: string | null;
  labs?: string | null;
  imaging?: string | null;
  context?: string | null;
}

export interface MedicalCaseAnalysis {
  explanation: string;
  possible_pathways: string[];
  red_flags: string[];
  suggested_research_terms: string[];
  simulation_script: string;
  disclaimer: string;
}

// ---------- Auth ----------

export interface LoginPayload {
  email: string;
  password: string;
}

export async function login(payload: LoginPayload): Promise<TokenResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Login failed (${res.status}): ${text || res.statusText}`);
  }

  return (await res.json()) as TokenResponse;
}

export async function fetchMe(token: string): Promise<MeResponse> {
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Failed to fetch /auth/me (${res.status}): ${text || res.statusText}`
    );
  }

  return (await res.json()) as MeResponse;
}

// ---------- Files ----------

export async function fetchFiles(token: string): Promise<FileRecord[]> {
  const res = await fetch(`${API_BASE}/files/`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Failed to fetch files (${res.status}): ${text || res.statusText}`
    );
  }

  return (await res.json()) as FileRecord[];
}

export async function uploadFile(
  file: File,
  token: string
): Promise<FileRecord> {
  const form = new FormData();
  form.append("uploaded", file);

  const res = await fetch(`${API_BASE}/files/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: form,
  });

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Upload failed (${res.status}): ${text || res.statusText}`
    );
  }

  return (await res.json()) as FileRecord;
}

// ---------- Workflows ----------

export async function runWorkflow(
  fileId: number,
  token: string
): Promise<WorkflowRunResponse> {
  const res = await fetch(`${API_BASE}/workflows/run`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ file_id: fileId }),
  });

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Workflow failed (${res.status}): ${text || res.statusText}`
    );
  }

  return (await res.json()) as WorkflowRunResponse;
}

// ---------- Activity ----------

export async function fetchMyActivity(token: string): Promise<ActivityItem[]> {
  const res = await fetch(`${API_BASE}/activity/`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Failed to fetch activity (${res.status}): ${text || res.statusText}`
    );
  }

  return (await res.json()) as ActivityItem[];
}

export async function fetchAllActivity(token: string): Promise<ActivityItem[]> {
  const res = await fetch(`${API_BASE}/activity/all`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Failed to fetch all activity (${res.status}): ${
        text || res.statusText
      }`
    );
  }

  return (await res.json()) as ActivityItem[];
}

// ---------- ELie Search ----------

export async function searchElie(
  query: string,
  token: string
): Promise<SearchResponse> {
  const params = new URLSearchParams({ q: query });

  const res = await fetch(`${API_BASE}/search/?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Search failed (${res.status}): ${text || res.statusText}`
    );
  }

  return (await res.json()) as SearchResponse;
}

// ---------- Chat / G-Intellect ----------

export async function sendChat(
  messages: ChatMessage[],
  token: string
): Promise<ChatApiResponse> {
  const res = await fetch(`${API_BASE}/chat/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ messages }),
  });

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Chat failed (${res.status}): ${text || res.statusText}`
    );
  }

  return (await res.json()) as ChatApiResponse;
}

// ---------- Medical API ----------

export async function medicalSearch(
  query: string,
  maxResults: number,
  token: string
): Promise<MedicalSearchResponse> {
  const res = await fetch(`${API_BASE}/medical/search`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query, max_results: maxResults }),
  });

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Medical search failed (${res.status}): ${text || res.statusText}`
    );
  }

  return (await res.json()) as MedicalSearchResponse;
}

export async function analyzeMedicalCase(
  payload: MedicalCaseInput,
  token: string
): Promise<MedicalCaseAnalysis> {
  const res = await fetch(`${API_BASE}/medical/analyze_case`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Medical case analysis failed (${res.status}): ${
        text || res.statusText
      }`
    );
  }

  return (await res.json()) as MedicalCaseAnalysis;
}

// ---------- Admin ----------

export async function fetchAdminUsers(token: string): Promise<AdminUser[]> {
  const res = await fetch(`${API_BASE}/admin/users`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Failed to fetch admin users (${res.status}): ${
        text || res.statusText
      }`
    );
  }

  return (await res.json()) as AdminUser[];
}
