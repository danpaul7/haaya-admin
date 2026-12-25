import type {
  AdminStats,
  AdminSubscriptionCatalog,
  AdminSubscriptionPlan,
  AiOverview,
  ChatReport,
  ChatReportStatus,
  PaginatedChatReports,
  SalesOverview,
  TraceExecutionDetail,
  TraceExecutionFilters,
  TraceExecutionPage,
  TraceFailures,
  TraceOverview,
  TracePayload,
  CreateAdminInput,
  CreateAdminResult,
  CreateUserInput,
  PaginatedActivity,
  PaginatedUsers,
  Plan,
  SellablePlanKey,
  SubscriptionFeatureCatalogItem,
  UpdateAdminInput,
  UpdatePlanFeaturesInput,
  UpdatePlanInput,
  UpdatePlanPricesInput,
  UpdateSubscriptionPlanInput,
  UpdateSystemSettingsInput,
  UpdateUsageLimitInput,
  UpdateUserInput,
  SystemSettings,
  ActivePresence,
  User,
  UserDetail,
  EmailPreview,
  WelcomeEmailSendResult,
} from "@/types/api";
import { ApiError } from "@/lib/api-error";

/**
 * Resolves API origin from env.
 * Local default: http://localhost:4101
 * Production (Vercel): set API_BASE_URL + NEXT_PUBLIC_API_BASE_URL to https://api.haayanutrition.com
 * NEXT_PUBLIC_* is required for client-component fetches.
 */
const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.API_BASE_URL ||
  "http://localhost:4101"
).replace(/\/$/, "");

export function getApiBaseUrl(): string {
  return API_BASE;
}

class ApiClient {
  private async request<T>(
    path: string,
    options: RequestInit = {},
    token?: string,
  ): Promise<T> {
    const headers: Record<string, string> = {
      ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      cache: "no-store",
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }));
      throw new ApiError(res.status, err.message ?? "Request failed");
    }

    return res.json();
  }

  async adminLogin(email: string, password: string) {
    return this.request<{
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
      user: User;
    }>("/v1/auth/admin/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  }

  async refresh(refreshToken: string) {
    return this.request<{
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
    }>("/v1/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
  }

  async logout(refreshToken: string) {
    return this.request<{ ok: boolean }>("/v1/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
  }

  async getStats(token: string) {
    return this.request<AdminStats>("/v1/admin/stats", {}, token);
  }

  async getActivePresence(token: string) {
    return this.request<ActivePresence>("/v1/admin/presence", {}, token);
  }

  async listUsers(
    token: string,
    params: {
      page?: number;
      search?: string;
      status?: string;
      role?: string;
      plan?: string;
      limit?: number;
    } = {},
  ) {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.search) qs.set("search", params.search);
    if (params.status) qs.set("status", params.status);
    if (params.role) qs.set("role", params.role);
    if (params.plan) qs.set("plan", params.plan);

    return this.request<PaginatedUsers>(`/v1/admin/users?${qs}`, {}, token);
  }

  async createUser(token: string, data: CreateUserInput) {
    return this.request<User>(
      "/v1/admin/users",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      token,
    );
  }

  async getUser(token: string, id: string) {
    return this.request<UserDetail>(`/v1/admin/users/${id}`, {}, token);
  }

  async updateUser(token: string, id: string, data: UpdateUserInput) {
    return this.request<User>(
      `/v1/admin/users/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
      token,
    );
  }

  async deleteUser(token: string, id: string) {
    return this.request<User>(`/v1/admin/users/${id}`, { method: "DELETE" }, token);
  }

  async sendWelcomeEmail(token: string, id: string) {
    return this.request<WelcomeEmailSendResult>(
      `/v1/admin/users/${id}/welcome-email`,
      { method: "POST" },
      token,
    );
  }

  async getWelcomeEmailPreview(token: string, name?: string) {
    const qs = name ? `?${new URLSearchParams({ name })}` : "";
    return this.request<EmailPreview>(`/v1/admin/emails/welcome/preview${qs}`, {}, token);
  }

  async listAdmins(
    token: string,
    params: { page?: number; search?: string; status?: string; limit?: number } = {},
  ) {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.search) qs.set("search", params.search);
    if (params.status) qs.set("status", params.status);
    return this.request<PaginatedUsers>(`/v1/admin/admins?${qs}`, {}, token);
  }

  async createAdmin(token: string, data: CreateAdminInput) {
    return this.request<CreateAdminResult>(
      "/v1/admin/admins",
      {
        method: "POST",
        body: JSON.stringify(data),
      },
      token,
    );
  }

  async updateAdmin(token: string, id: string, data: UpdateAdminInput) {
    return this.request<User>(
      `/v1/admin/admins/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
      token,
    );
  }

  async deleteAdmin(token: string, id: string) {
    return this.request<User>(`/v1/admin/admins/${id}`, { method: "DELETE" }, token);
  }

  async listPlans(token: string) {
    return this.request<{ plans: Plan[] }>("/v1/admin/plans", {}, token);
  }

  async updatePlan(token: string, key: string, data: UpdatePlanInput) {
    return this.request<Plan>(
      `/v1/admin/plans/${key}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
      token,
    );
  }

  async listSubscriptionCatalog(token: string) {
    return this.request<AdminSubscriptionCatalog>("/v1/admin/subscriptions/plans", {}, token);
  }

  async updateSubscriptionPlan(
    token: string,
    planKey: SellablePlanKey,
    data: UpdateSubscriptionPlanInput,
  ) {
    return this.request<{ plan: AdminSubscriptionPlan; features: SubscriptionFeatureCatalogItem[] }>(
      `/v1/admin/subscriptions/plans/${planKey}`,
      { method: "PATCH", body: JSON.stringify(data) },
      token,
    );
  }

  async updateSubscriptionPlanFeatures(
    token: string,
    planKey: SellablePlanKey,
    data: UpdatePlanFeaturesInput,
  ) {
    return this.request<{ plan: AdminSubscriptionPlan; features: SubscriptionFeatureCatalogItem[] }>(
      `/v1/admin/subscriptions/plans/${planKey}/features`,
      { method: "PUT", body: JSON.stringify(data) },
      token,
    );
  }

  async updateSubscriptionPlanPrices(
    token: string,
    planKey: SellablePlanKey,
    data: UpdatePlanPricesInput,
  ) {
    return this.request<{ plan: AdminSubscriptionPlan; features: SubscriptionFeatureCatalogItem[] }>(
      `/v1/admin/subscriptions/plans/${planKey}/prices`,
      { method: "PUT", body: JSON.stringify(data) },
      token,
    );
  }

  async updateSubscriptionUsageLimit(
    token: string,
    planKey: SellablePlanKey,
    data: UpdateUsageLimitInput,
  ) {
    return this.request<{ plan: AdminSubscriptionPlan; features: SubscriptionFeatureCatalogItem[] }>(
      `/v1/admin/subscriptions/plans/${planKey}/limits`,
      { method: "PUT", body: JSON.stringify(data) },
      token,
    );
  }

  async getAiOverview(token: string) {
    return this.request<AiOverview>("/v1/admin/ai/overview", {}, token);
  }

  async getSalesOverview(token: string, options: { includeSandbox?: boolean } = {}) {
    const qs = new URLSearchParams();
    if (options.includeSandbox) qs.set("includeSandbox", "true");
    return this.request<SalesOverview>(`/v1/admin/sales/overview?${qs}`, {}, token);
  }

  async getObservabilityOverview(token: string, range: { from?: string; to?: string } = {}) {
    const qs = new URLSearchParams();
    if (range.from) qs.set("from", range.from);
    if (range.to) qs.set("to", range.to);
    return this.request<TraceOverview>(`/v1/admin/observability/overview?${qs}`, {}, token);
  }

  async listTraceExecutions(token: string, filters: TraceExecutionFilters = {}) {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value === undefined || value === null || value === "" || value === false) continue;
      qs.set(key, String(value));
    }
    return this.request<TraceExecutionPage>(`/v1/admin/observability/executions?${qs}`, {}, token);
  }

  async getTraceExecution(token: string, executionId: string) {
    return this.request<TraceExecutionDetail>(
      `/v1/admin/observability/executions/${encodeURIComponent(executionId)}`,
      {},
      token,
    );
  }

  async getTraceSpanPayload(token: string, spanId: string) {
    return this.request<TracePayload>(
      `/v1/admin/observability/spans/${encodeURIComponent(spanId)}/payload`,
      {},
      token,
    );
  }

  async getTraceExecutionPayload(token: string, executionId: string) {
    return this.request<TracePayload>(
      `/v1/admin/observability/executions/${encodeURIComponent(executionId)}/payload`,
      {},
      token,
    );
  }

  async getTraceFailures(token: string, range: { from?: string; to?: string } = {}) {
    const qs = new URLSearchParams();
    if (range.from) qs.set("from", range.from);
    if (range.to) qs.set("to", range.to);
    return this.request<TraceFailures>(`/v1/admin/observability/failures?${qs}`, {}, token);
  }

  async getSettings(token: string) {
    return this.request<SystemSettings>("/v1/admin/settings", {}, token);
  }

  async updateSettings(token: string, data: UpdateSystemSettingsInput) {
    return this.request<SystemSettings>(
      "/v1/admin/settings",
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
      token,
    );
  }

  async listChatReports(
    token: string,
    params: { page?: number; status?: ChatReportStatus; limit?: number } = {},
  ) {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.status) qs.set("status", params.status);
    return this.request<PaginatedChatReports>(`/v1/admin/chat-reports?${qs}`, {}, token);
  }

  async updateChatReport(token: string, id: string, status: ChatReportStatus) {
    return this.request<ChatReport>(
      `/v1/admin/chat-reports/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify({ status }) },
      token,
    );
  }

  async listActivity(
    token: string,
    params: { page?: number; type?: string; limit?: number; search?: string } = {},
  ) {
    const qs = new URLSearchParams();
    if (params.page) qs.set("page", String(params.page));
    if (params.type) qs.set("type", params.type);
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.search) qs.set("search", params.search);
    return this.request<PaginatedActivity>(`/v1/admin/activity?${qs}`, {}, token);
  }
}

export const apiClient = new ApiClient();
