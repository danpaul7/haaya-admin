export type UserRole = "user" | "admin" | "ai_admin";
export type UserStatus = "active" | "suspended" | "deleted";
export type UserPlan = "free" | "plus" | "pro" | "premium";
export type SellablePlanKey = "free" | "premium";
export type BillingDuration = "monthly" | "quarterly" | "six_month" | "yearly";
export type ActivityType =
  | "signup"
  | "login"
  | "logout"
  | "nutrition_log"
  | "ai_request"
  | "goal_update"
  | "status_change";

export type AiUsageFeature =
  | "chat"
  | "scan_food"
  | "scan_product"
  | "scan_text"
  | "scan_refine"
  | "scan_listen"
  | "scan_barcode"
  | "day_log_extract"
  | "day_log_analyze"
  | "chat_parse"
  | "daily_summary"
  | "photo_note"
  | "photo_gap"
  | "parse_log"
  | "suggest_meals"
  | "suggest_target";

export const AI_USAGE_FEATURES: AiUsageFeature[] = [
  "chat",
  "scan_food",
  "scan_product",
  "scan_text",
  "scan_refine",
  "scan_listen",
  "scan_barcode",
  "day_log_extract",
  "day_log_analyze",
  "chat_parse",
  "daily_summary",
  "photo_note",
  "photo_gap",
  "parse_log",
  "suggest_meals",
  "suggest_target",
];

export const AI_FEATURE_LABELS: Record<AiUsageFeature, string> = {
  chat: "Chat",
  scan_food: "Scan food",
  scan_product: "Scan product",
  scan_text: "Scan text",
  scan_refine: "Refine estimate",
  scan_listen: "Voice log",
  scan_barcode: "Barcode lookup",
  day_log_extract: "Day log extract",
  day_log_analyze: "Day log analyze",
  chat_parse: "Chat meal parse",
  daily_summary: "Daily summary",
  photo_note: "Photo note",
  photo_gap: "Photo gap",
  parse_log: "Parse log",
  suggest_meals: "Suggest meals",
  suggest_target: "Suggest target",
};

export interface UserProfile {
  age?: number;
  gender?: string;
  heightCm?: number;
  weightKg?: number;
  timezone?: string;
  country?: string;
  phone?: string;
  location?: string;
  dateOfBirth?: string;
  activityLevel?: string;
  goal?: string;
  workoutsPerWeek?: number;
}

export interface MacroTargets {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface User {
  id: string;
  email?: string;
  displayName?: string;
  role: UserRole;
  adminPermissions?: AdminPermission[];
  status: UserStatus;
  plan: UserPlan;
  profile?: UserProfile;
  appleId?: string;
  macroTargets?: MacroTargets;
  createdAt: string;
  updatedAt: string;
  lastActiveAt?: string;
  deletedAt?: string;
}

export interface CreateUserInput {
  displayName: string;
  email: string;
  password?: string;
  plan?: UserPlan;
  profile?: UserProfile;
}

export interface UpdateUserInput {
  displayName?: string;
  email?: string;
  role?: UserRole;
  status?: UserStatus;
  plan?: UserPlan;
  profile?: UserProfile;
  macroTargets?: MacroTargets;
}

export interface CreateAdminInput {
  displayName: string;
  email: string;
  password?: string;
  role?: "admin" | "ai_admin";
}

export type CreateAdminResult = User & {
  initialPassword?: string;
};

export type AdminPermission = "ai_payloads";

export interface UpdateAdminInput {
  displayName?: string;
  email?: string;
  password?: string;
  status?: UserStatus;
  adminPermissions?: AdminPermission[];
}

export interface DayCount {
  date: string;
  count: number;
}

export interface AdminStats {
  totalUsers: number;
  newUsersThisWeek: number;
  activeToday: number;
  suspendedUsers: number;
  planBreakdown: { free: number; plus: number; pro: number };
  freeUsers?: number;
  paidUsers?: number;
  aiJobsToday: number;
  aiJobsThisWeek: number;
  aiJobsTotal: number;
  aiFailedToday: number;
  aiEstimatedCostUsd?: number;
  avgMonthlyAiCostPerUserUsd?: number;
  loginsToday: number;
  signupsByDay: DayCount[];
  aiJobsByDay: DayCount[];
  recentSignups: User[];
}

export interface ActivityEvent {
  id: string;
  userId: string;
  type: ActivityType;
  metadata: Record<string, unknown>;
  createdAt: string;
  userDisplayName?: string;
  userEmail?: string;
}

export interface AiUsageCall {
  id: string;
  userId: string;
  feature: AiUsageFeature;
  status: "success" | "failed";
  model?: string;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  latencyMs: number;
  error?: string;
  createdAt: string;
  displayName?: string;
  email?: string;
}

export interface AiUsage {
  total: number;
  today: number;
  thisWeek: number;
  failed: number;
  byFeature: Record<AiUsageFeature, number>;
  byType: { parse_log: number; suggest_meals: number };
  tokens: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  estimatedCostUsd?: number;
  avgMonthlyCostUsd?: number;
  aiDailyLimit: number | null;
  recentCalls: AiUsageCall[];
}

export interface Goal {
  id: string;
  userId: string;
  title: string;
  startingBodyFat: number;
  currentBodyFat: number;
  targetBodyFat: number;
  startingWeight: number;
  currentWeight: number;
  targetWeight: number;
  targetDate?: string;
  status: "on_track" | "behind" | "ahead";
  progressPercent: number;
  remainingWeight: number;
  createdAt: string;
  updatedAt: string;
}

export interface UserDetail {
  user: User;
  goal: Goal | null;
  aiUsage: AiUsage;
  loginActivity: ActivityEvent[];
  activity: ActivityEvent[];
}

export interface AiDayStats {
  date: string;
  count: number;
  tokens: number;
  estimatedCostUsd: number;
}

export interface AiFeatureStats {
  feature: AiUsageFeature;
  count: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
}

export interface AiModelStats {
  model: string;
  label: string;
  count: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
}

export type SalesBillingDuration = "monthly" | "quarterly" | "six_month" | "yearly";

export interface SalesOverview {
  generatedAt: string;
  includeSandbox: boolean;
  currency: "INR";
  totals: {
    activeSubscribers: number;
    totalUsers: number;
    freeUsers: number;
    grossRevenueInr: number;
    mrrInr: number;
    arpuInr: number;
    newSubscriptionsLast30: number;
  };
  plans: Array<{
    billingDuration: SalesBillingDuration;
    productId: string | null;
    months: number;
    priceInr: number;
    subscribers: number;
    grossRevenueInr: number;
    mrrInr: number;
  }>;
  statusBreakdown: {
    active: number;
    grace_period: number;
    billing_retry: number;
    expired: number;
    revoked: number;
  };
  aiCost: {
    allTimeUsd: number;
    last30Usd: number;
    last30PremiumUsd: number;
    last30FreeUsd: number;
    allTimePremiumUsd: number;
    allTimeFreeUsd: number;
    premiumUsersWithAi: number;
    freeUsersWithAi: number;
    perPremiumUserLast30Usd: number;
    perFreeUserLast30Usd: number;
  };
  series: Array<{ date: string; newSubscriptions: number; aiCostUsd: number }>;
  topUsers: Array<{
    userId: string;
    email: string | null;
    displayName: string | null;
    plan: "premium" | "free";
    billingDuration: SalesBillingDuration | null;
    mrrInr: number;
    aiCostUsd: number;
    aiCostLast30Usd: number;
    aiCalls: number;
    tokens: number;
  }>;
}

export interface AiOverview {
  total: number;
  today: number;
  thisWeek: number;
  failed: number;
  failureRate: number;
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  todayTokens: number;
  weekTokens: number;
  estimatedCostUsd: number;
  todayCostUsd: number;
  weekCostUsd: number;
  avgTokensPerCall: number;
  byFeature: Record<AiUsageFeature, number>;
  byFeatureStats: AiFeatureStats[];
  byModel: AiModelStats[];
  byType: { parse_log: number; suggest_meals: number };
  byStatus: {
    pending: number;
    processing: number;
    completed: number;
    failed: number;
    success: number;
  };
  byDay: AiDayStats[];
  topUsers: {
    userId: string;
    displayName?: string;
    email?: string;
    plan: string;
    count: number;
    totalTokens: number;
    promptTokens: number;
    completionTokens: number;
    estimatedCostUsd: number;
    todayTokens: number;
    weekTokens: number;
    todayCostUsd: number;
  }[];
  recentCalls: (AiUsageCall & { estimatedCostUsd?: number; modelLabel?: string })[];
  pricing: {
    model: string;
    label: string;
    inputPerMTok: number;
    outputPerMTok: number;
  }[];
}

export interface Plan {
  key: UserPlan;
  name: string;
  description: string;
  features: string[];
  aiDailyLimit: number | null;
  sortOrder: number;
  subscriberCount: number;
  updatedAt: string;
}

export interface SubscriptionFeatureCatalogItem {
  featureKey: string;
  displayName: string;
  description: string;
  category: string;
  sortOrder: number;
  isActive: boolean;
}

export interface SubscriptionPlanFeature {
  featureKey: string;
  displayName: string;
  description: string;
  category: string;
  sortOrder: number;
  isEnabled: boolean;
}

export interface SubscriptionPlanPrice {
  billingDuration: BillingDuration;
  amount: number;
  currency: string;
  appStoreProductId?: string | null;
}

export interface SubscriptionUsageLimit {
  featureKey: string;
  limitValue: number;
  resetPeriod: string;
}

export interface AdminSubscriptionPlan {
  planKey: SellablePlanKey;
  displayName: string;
  description: string;
  positioning: string;
  hierarchyLevel: number;
  displayOrder: number;
  badgeLabel?: string | null;
  isActive: boolean;
  isPublished: boolean;
  prices: SubscriptionPlanPrice[];
  features: SubscriptionPlanFeature[];
  usageLimits: SubscriptionUsageLimit[];
  subscriberCount: number;
  updatedAt: string;
}

export interface AdminSubscriptionCatalog {
  plans: AdminSubscriptionPlan[];
  features: SubscriptionFeatureCatalogItem[];
}

export interface UpdateSubscriptionPlanInput {
  displayName?: string;
  description?: string;
  positioning?: string;
  badgeLabel?: string | null;
  displayOrder?: number;
  hierarchyLevel?: number;
  isActive?: boolean;
  isPublished?: boolean;
  confirm?: true;
}

export interface UpdatePlanFeaturesInput {
  features: Array<{ featureKey: string; isEnabled: boolean }>;
}

export interface UpdatePlanPricesInput {
  prices: Array<{
    billingDuration: BillingDuration;
    amount: number;
    currency?: string;
    isActive?: boolean;
  }>;
  confirm: true;
}

export interface UpdateUsageLimitInput {
  featureKey?: string;
  limitValue: number;
  resetPeriod?: "daily" | "monthly";
}

export interface SystemSettings {
  maintenanceEnabled: boolean;
}

export interface UpdateSystemSettingsInput {
  maintenanceEnabled: boolean;
}

export interface ActivePresenceUser {
  id: string;
  displayName?: string;
  email?: string;
  lastActiveAt: string;
}

export interface ActivePresence {
  activeNow: number;
  windowMinutes: number;
  users: ActivePresenceUser[];
}

export interface WelcomeEmailSendResult {
  delivered: boolean;
  sentAt: string | null;
  skippedReason: string | null;
}

export interface EmailPreview {
  subject: string;
  html: string;
  text: string;
}

export interface UpdatePlanInput {
  name?: string;
  description?: string;
  features?: string[];
  aiDailyLimit?: number | null;
}

export interface PaginatedUsers {
  users: User[];
  total: number;
  page: number;
  limit: number;
}

export interface PaginatedActivity {
  events: ActivityEvent[];
  total: number;
  page: number;
  limit: number;
}

// ---------------------------------------------------------------------------
// AI observability
// ---------------------------------------------------------------------------

export type TraceStatus =
  | "PENDING"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "PARTIAL"
  | "RETRIED"
  | "CANCELLED"
  | "TIMEOUT";

export type TraceSpanType =
  | "AI_INFERENCE"
  | "DETERMINISTIC_CALCULATION"
  | "EXTERNAL_API"
  | "DATABASE_OPERATION"
  | "VALIDATION"
  | "FILE_PROCESSING"
  | "OTHER";

export interface TraceTokens {
  input: number;
  output: number;
  total: number;
  kind: "provider_reported" | "estimated" | "none";
}

export interface TraceCost {
  amountUsd: number | null;
  status: "estimated" | "unknown" | "not_applicable";
  incomplete?: boolean;
}

export interface TraceExecutionSummary {
  executionId: string;
  operation: string;
  status: TraceStatus;
  outcome: string;
  httpStatus: number | null;
  route: string | null;
  user: { id: string; email?: string; displayName?: string } | null;
  startedAt: string;
  completedAt: string | null;
  durationMs: number | null;
  source: string | null;
  appVersion: string | null;
  correlationId: string;
  errorSummary: string | null;
  childCount: number;
  failedChildCount: number;
  fallbackCount: number;
  models: string[];
  services: string[];
  tokens: TraceTokens;
  cost: TraceCost;
  hasInput: boolean;
  hasOutput: boolean;
}

export interface TraceSpan {
  spanId: string;
  parentSpanId: string | null;
  sequence: number;
  name: string;
  type: TraceSpanType;
  origin: "backend" | "ai-service" | "worker";
  provider: string | null;
  model: string | null;
  promptName: string | null;
  promptHash: string | null;
  startedAt: string;
  completedAt: string | null;
  durationMs: number | null;
  status: TraceStatus;
  attempt: number;
  retryOf: string | null;
  fallbackOf: string | null;
  tokens: TraceTokens;
  cost: TraceCost;
  error: { message: string; type: string | null; code: string | null; stack: string | null } | null;
  hasPayload: boolean;
  metadata: Record<string, unknown>;
}

export interface TraceExecutionDetail {
  execution: TraceExecutionSummary;
  spans: TraceSpan[];
  images: { sha256: string; bytes: number; mime: string; expiresAt: string }[];
  metadata: Record<string, unknown>;
  canViewPayloads: boolean;
}

export interface TracePayload {
  ownerId: string;
  ownerType: "span" | "execution";
  input: unknown;
  rawOutput: unknown;
  parsedOutput: unknown;
  images: Record<string, { url: string; mime: string; bytes: number }>;
  available: boolean;
}

export interface TraceExecutionPage {
  items: TraceExecutionSummary[];
  nextCursor: string | null;
}

export interface TraceFailureGroup {
  key: string;
  stage: string;
  spanType: string;
  errorType: string;
  message: string;
  count: number;
  lastSeen: string;
  sampleExecutionIds: string[];
  models: string[];
  services: string[];
}

export interface TraceFailures {
  range: { from: string; to: string };
  groups: TraceFailureGroup[];
}

export interface TraceOverview {
  range: { from: string; to: string; bucket: "hour" | "day" };
  totals: {
    executions: number;
    completed: number;
    failed: number;
    partial: number;
    timeout: number;
    cancelled: number;
    running: number;
    successRate: number | null;
    avgDurationMs: number | null;
    p50DurationMs: number | null;
    p95DurationMs: number | null;
    tokens: { input: number; output: number; total: number; executionsWithEstimatedTokens: number };
    estimatedCostUsd: number;
    executionsWithUnknownCost: number;
  };
  byOperation: {
    operation: string;
    count: number;
    failed: number;
    failureRate: number;
    avgDurationMs: number | null;
    estimatedCostUsd: number;
    tokens: number;
  }[];
  byModel: {
    model: string;
    calls: number;
    failed: number;
    avgDurationMs: number | null;
    inputTokens: number;
    outputTokens: number;
    estimatedCostUsd: number;
    callsWithUnknownCost: number;
  }[];
  byService: { service: string; calls: number; failed: number; retried: number; avgDurationMs: number | null }[];
  series: {
    bucket: string;
    executions: number;
    failed: number;
    estimatedCostUsd: number;
    avgDurationMs: number | null;
  }[];
  topFailures: TraceFailureGroup[];
  tracing: {
    enabled: boolean;
    writer: { flushes: number; written: number; dropped: number; failures: number; pending: number; lastError?: string };
  };
}

export interface TraceExecutionFilters {
  cursor?: string;
  limit?: number;
  userId?: string;
  email?: string;
  executionId?: string;
  operation?: string;
  service?: string;
  model?: string;
  status?: string;
  from?: string;
  to?: string;
  failedOnly?: boolean;
}

export type ChatReportStatus = "open" | "resolved";

export interface ChatReport {
  id: string;
  userId: string;
  userEmail: string | null;
  conversationId: string;
  messageId: string;
  reason: "inaccurate" | "unsafe" | "not_helpful" | "other";
  note: string | null;
  messageContent: string;
  status: ChatReportStatus;
  createdAt: string;
  resolvedAt: string | null;
}

export interface PaginatedChatReports {
  items: ChatReport[];
  total: number;
  page: number;
  limit: number;
}
