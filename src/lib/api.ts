import { invoke } from "@tauri-apps/api/core";
import type {
  Account,
  AppBootstrap,
  BudgetsAndGoalsView,
  CardInvoiceView,
  Category,
  CreditCard,
  DashboardSummary,
  Goal,
  GoalMovement,
  PaymentPreferences,
  ProfileSummary,
  ReportsSummary,
  Salary,
  StorageInfo,
  ThemeMode,
  TransactionFilter,
  TransactionInput,
  TransactionView,
} from "../types";

export const api = {
  // Bootstrap & Theme
  getBootstrap: () => invoke<AppBootstrap>("get_bootstrap"),
  completeOnboarding: () => invoke<void>("complete_onboarding"),
  getTheme: () => invoke<ThemeMode>("get_theme"),
  setTheme: (theme: ThemeMode) => invoke<ThemeMode>("set_theme", { theme }),
  getPaymentPreferences: () =>
    invoke<PaymentPreferences>("get_payment_preferences"),
  setPaymentPreferences: (params: {
    defaultPaymentMethod: string | null;
    defaultAccountId: string | null;
    defaultCardId: string | null;
  }) =>
    invoke<PaymentPreferences>("set_payment_preferences", {
      defaultPaymentMethod: params.defaultPaymentMethod,
      defaultAccountId: params.defaultAccountId,
      defaultCardId: params.defaultCardId,
    }),
  getStorageInfo: () => invoke<StorageInfo>("get_storage_info"),

  // Profiles
  listProfiles: () => invoke<ProfileSummary[]>("list_profiles"),
  createProfile: (params: {
    name: string;
    color?: string;
    avatarPattern?: string;
    password?: string | null;
    initialBalanceCents?: number;
    switchNow?: boolean;
  }) =>
    invoke<ProfileSummary>("create_profile", {
      name: params.name,
      color: params.color ?? null,
      avatarPattern: params.avatarPattern ?? "starburst",
      password: params.password ?? null,
      initialBalanceCents: params.initialBalanceCents ?? 0,
      switchNow: params.switchNow ?? true,
    }),
  updateProfile: (params: {
    profileId: string;
    name?: string;
    color?: string;
    avatarPattern?: string;
    password?: string | null;
    removePassword?: boolean;
    initialBalanceCents?: number;
  }) =>
    invoke<void>("update_profile", {
      profileId: params.profileId,
      name: params.name ?? null,
      color: params.color ?? null,
      avatarPattern: params.avatarPattern ?? null,
      password: params.password ?? null,
      removePassword: params.removePassword ?? false,
      initialBalanceCents: params.initialBalanceCents ?? null,
    }),
  verifyProfilePassword: (profileId: string, password: string) =>
    invoke<boolean>("verify_profile_password", { profileId, password }),
  switchProfile: (profileId: string, password?: string | null) =>
    invoke<string>("switch_profile", { profileId, password: password ?? null }),
  deleteProfile: (profileId: string) =>
    invoke<void>("delete_profile", { profileId }),
  seedDemoData: () => invoke<void>("seed_demo_data"),

  // Accounts & categories
  listAccounts: () => invoke<Account[]>("list_accounts"),
  createAccount: (params: {
    name: string;
    accountType: string;
    initialBalanceCents: number;
    color?: string;
  }) =>
    invoke<Account>("create_account", {
      name: params.name,
      accountType: params.accountType,
      initialBalanceCents: params.initialBalanceCents,
      color: params.color ?? "#10B981",
    }),
  deleteAccount: (id: string) => invoke<void>("delete_account", { id }),

  listCategories: () => invoke<Category[]>("list_categories"),
  createCategory: (params: {
    name: string;
    kind: string;
    color: string;
    budgetLimitCents: number;
    isEssential: boolean;
  }) =>
    invoke<Category>("create_category", {
      name: params.name,
      kind: params.kind,
      color: params.color,
      budgetLimitCents: params.budgetLimitCents,
      isEssential: params.isEssential,
    }),
  deleteCategory: (id: string) => invoke<void>("delete_category", { id }),
  updateCategoryBudget: (categoryId: string, budgetLimitCents: number) =>
    invoke<void>("update_category_budget", { categoryId, budgetLimitCents }),

  // Transactions
  listTransactions: (filter: TransactionFilter) =>
    invoke<TransactionView[]>("list_transactions", { filter }),
  createTransaction: (input: TransactionInput) =>
    invoke<string[]>("create_transaction", { input }),
  updateTransaction: (id: string, input: TransactionInput) =>
    invoke<void>("update_transaction", { id, input }),
  toggleTransactionStatus: (id: string) =>
    invoke<string>("toggle_transaction_status", { id }),
  deleteTransaction: (id: string) => invoke<void>("delete_transaction", { id }),

  // Dashboard
  getDashboardSummary: (year: number, month: number) =>
    invoke<DashboardSummary>("get_dashboard_summary", { year, month }),

  // Credit Cards
  listCardsWithInvoices: (year: number, month: number) =>
    invoke<CardInvoiceView[]>("list_cards_with_invoices", { year, month }),
  createCard: (params: {
    nickname: string;
    last4?: string | null;
    limitCents: number;
    closingDay: number;
    dueDay: number;
    color?: string;
  }) =>
    invoke<CreditCard>("create_card", {
      nickname: params.nickname,
      last4: params.last4 ?? null,
      limitCents: params.limitCents,
      closingDay: params.closingDay,
      dueDay: params.dueDay,
      color: params.color ?? "#7C3AED",
    }),
  deleteCard: (id: string) => invoke<void>("delete_card", { id }),
  payCardInvoice: (params: {
    cardId: string;
    year: number;
    month: number;
    accountId?: string | null;
  }) =>
    invoke<number>("pay_card_invoice", {
      cardId: params.cardId,
      year: params.year,
      month: params.month,
      accountId: params.accountId ?? null,
    }),

  // Budgets & Goals (Caixinhas)
  getBudgetsAndGoals: (year: number, month: number) =>
    invoke<BudgetsAndGoalsView>("get_budgets_and_goals", { year, month }),
  createGoal: (params: {
    name: string;
    targetCents: number;
    currentCents: number;
    deadline?: string | null;
    color?: string;
    purpose?: string;
    institution?: string | null;
    notes?: string | null;
  }) =>
    invoke<Goal>("create_goal", {
      name: params.name,
      targetCents: params.targetCents,
      currentCents: params.currentCents,
      deadline: params.deadline ?? null,
      color: params.color ?? "#10B981",
      purpose: params.purpose ?? "Objetivo",
      institution: params.institution ?? null,
      notes: params.notes ?? null,
    }),
  contributeGoal: (id: string, deltaCents: number, note?: string | null) =>
    invoke<number>("contribute_goal", { id, deltaCents, note: note ?? null }),
  deleteGoal: (id: string) => invoke<void>("delete_goal", { id }),
  listGoalMovements: (goalId?: string | null, limit?: number) =>
    invoke<GoalMovement[]>("list_goal_movements", {
      goalId: goalId ?? null,
      limit: limit ?? 25,
    }),

  // Salaries (Fixed Income)
  listSalaries: () => invoke<Salary[]>("list_salaries"),
  createSalary: (params: {
    sourceName: string;
    roleLabel?: string | null;
    amountCents: number;
    payDay: number;
    accountId?: string | null;
    notes?: string | null;
  }) =>
    invoke<Salary>("create_salary", {
      sourceName: params.sourceName,
      roleLabel: params.roleLabel ?? null,
      amountCents: params.amountCents,
      payDay: params.payDay,
      accountId: params.accountId ?? null,
      notes: params.notes ?? null,
    }),
  toggleSalaryActive: (id: string, isActive: boolean) =>
    invoke<void>("toggle_salary_active", { id, isActive }),
  deleteSalary: (id: string) => invoke<void>("delete_salary", { id }),
  recordSalaryForMonth: (salaryId: string, year: number, month: number) =>
    invoke<string>("record_salary_for_month", { salaryId, year, month }),

  // Reports & Exports
  getReportsSummary: (year: number, month: number) =>
    invoke<ReportsSummary>("get_reports_summary", { year, month }),
  exportTransactionsCsv: (year?: number, month?: number) =>
    invoke<string>("export_transactions_csv", {
      year: year ?? null,
      month: month ?? null,
    }),
  exportProfileJson: () => invoke<string>("export_profile_json"),
  importProfileJson: (jsonStr: string) =>
    invoke<number>("import_profile_json", { jsonStr }),
};
