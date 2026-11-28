export type UserRole = "user" | "admin";
export type UserStatus = "active" | "suspended" | "deleted";
export type UserPlan = "free" | "plus" | "pro";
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
  password: string;
}

export interface UpdateAdminInput {
  displayName?: string;
  email?: string;
  password?: string;
  status?: UserStatus;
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
  aiJobsToday: number;
  aiJobsThisWeek: number;
  aiJobsTotal: number;
  aiFailedToday: number;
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
