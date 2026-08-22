import type {
  AccountRole,
  ApiErrorResponse,
  CreateEmployeeRequest,
  HrWorkspaceResponse,
  LeaveRequest,
  LeaveStatus,
  LoginRequest,
  LoginResponse,
  PublicEmployeeDocument,
  PublicHrDocument,
  SessionDocument,
} from "../types/dayflow";

const API_ROOT = "/api";

export class DayflowApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, status: number, code: string, details?: unknown) {
    super(message);
    this.name = "DayflowApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_ROOT}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch (error) {
    throw new DayflowApiError(
      `Could not reach the Dayflow API${error instanceof Error ? `: ${error.message}` : "."}`,
      0,
      "NETWORK_ERROR",
    );
  }

  const payload = await response.json().catch(() => null) as T | ApiErrorResponse | null;
  if (!response.ok) {
    const apiError = payload && typeof payload === "object" && "error" in payload
      ? payload.error
      : undefined;
    throw new DayflowApiError(
      apiError?.message ?? `Dayflow API request failed with status ${response.status}.`,
      response.status,
      apiError?.code ?? "HTTP_ERROR",
      apiError?.details,
    );
  }
  if (payload === null) {
    throw new DayflowApiError("Dayflow API returned an empty or invalid JSON response.", response.status, "INVALID_RESPONSE");
  }
  return payload as T;
}

export function login(input: LoginRequest): Promise<LoginResponse> {
  return requestJson("/auth/login", { method: "POST", body: JSON.stringify(input) });
}

export function getSession(userId: string): Promise<SessionDocument> {
  return requestJson(`/session/${encodeURIComponent(userId)}`);
}

export function getHrWorkspace(userId: string): Promise<HrWorkspaceResponse> {
  return requestJson(`/hr/${encodeURIComponent(userId)}/workspace`);
}

export function saveEmployeeDocument(
  employeeId: string,
  document: PublicEmployeeDocument,
): Promise<PublicEmployeeDocument> {
  return requestJson(`/employees/${encodeURIComponent(employeeId)}`, {
    method: "PUT",
    body: JSON.stringify(document),
  });
}

export function saveHrDocument(userId: string, document: PublicHrDocument): Promise<PublicHrDocument> {
  return requestJson(`/hr/${encodeURIComponent(userId)}`, {
    method: "PUT",
    body: JSON.stringify(document),
  });
}

export function createEmployee(input: CreateEmployeeRequest): Promise<PublicEmployeeDocument> {
  return requestJson("/employees", { method: "POST", body: JSON.stringify(input) });
}

export function reviewLeave(
  employeeId: string,
  requestId: string,
  status: Exclude<LeaveStatus, "Pending">,
  reviewedBy: string,
): Promise<LeaveRequest> {
  return requestJson(`/leave/${encodeURIComponent(employeeId)}/${encodeURIComponent(requestId)}`, {
    method: "PATCH",
    body: JSON.stringify({ status, reviewedBy }),
  });
}

export function changeEmployeePassword(
  employeeId: string,
  currentPassword: string,
  newPassword: string,
): Promise<PublicEmployeeDocument> {
  return requestJson(`/employees/${encodeURIComponent(employeeId)}/password`, {
    method: "PATCH",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export type { AccountRole };
