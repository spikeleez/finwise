export type ThemeMode = "light" | "dark" | "blackout";

export type NavTab =
  | "dashboard"
  | "transactions"
  | "cards"
  | "wealth"
  | "budgets"
  | "reports"
  | "accounts"
  | "settings";

export interface AppBootstrap {
  theme: ThemeMode;
  onboarding_completed: boolean;
  active_profile_has_password: boolean;
  active_profile_id: string;
}

export interface PaymentPreferences {
  default_payment_method: string | null;
  default_account_id: string | null;
  default_card_id: string | null;
}

export interface ProfileSummary {
  id: string;
  name: string;
  initials: string;
  color: string;
  avatar_pattern: string;
  has_password: boolean;
  db_filename: string;
  db_size_bytes: number;
  account_count: number;
  total_balance_cents: number;
  is_active: boolean;
  created_at: string;
}

export interface Account {
  id: string;
  name: string;
  account_type: "checking" | "savings" | "cash" | "investment" | string;
  initial_balance_cents: number;
  current_balance_cents: number;
  color: string;
  created_at: string;
}

export interface CreditCard {
  id: string;
  nickname: string;
  last4: string | null;
  limit_cents: number;
  closing_day: number;
  due_day: number;
  color: string;
  created_at: string;
}

export interface FutureInvoiceProjection {
  year: number;
  month: number;
  label: string;
  total_cents: number;
  item_count: number;
}

export interface CardInvoiceView {
  card: CreditCard;
  current_invoice_cents: number;
  total_unpaid_cents: number;
  available_limit_cents: number;
  invoice_status: "open" | "closed" | "paid" | string;
  items: TransactionView[];
  future_projections: FutureInvoiceProjection[];
}

export interface Category {
  id: string;
  name: string;
  kind: "expense" | "income" | string;
  color: string;
  budget_limit_cents: number;
  is_essential: boolean;
}

export interface TransactionView {
  id: string;
  tx_type: "income" | "expense" | "transfer" | string;
  amount_cents: number;
  description: string;
  date: string;
  category_id: string | null;
  category_name: string;
  category_color: string;
  account_id: string | null;
  account_name: string;
  target_account_id: string | null;
  target_account_name: string | null;
  card_id: string | null;
  card_label: string | null;
  status: "paid" | "pending" | string;
  installment_group_id: string | null;
  installment_number: number | null;
  installment_total: number | null;
  installment_group_total_cents: number | null;
  installment_group_paid_count: number | null;
  is_recurring: boolean;
  notes: string | null;
  service_icon: string | null;
  payment_method: string | null;
  created_at: string;
}

export interface TransactionInput {
  tx_type: "income" | "expense" | "transfer";
  amount_cents: number;
  description: string;
  date: string;
  category_id: string | null;
  account_id: string | null;
  target_account_id: string | null;
  card_id: string | null;
  status: "paid" | "pending";
  installments: number | null;
  is_recurring: boolean;
  notes: string | null;
  service_icon: string | null;
  payment_method: string | null;
  update_all_installments?: boolean;
}

export interface TransactionFilter {
  year?: number;
  month?: number;
  tx_type?: string;
  category_id?: string;
  account_id?: string;
  card_id?: string;
  payment_method?: string;
  service_icon?: string;
  status?: string;
  search?: string;
}

export interface MonthFlowPoint {
  year: number;
  month: number;
  label: string;
  income_cents: number;
  expense_cents: number;
  net_cents: number;
}

export interface CategorySpend {
  category_id: string;
  name: string;
  color: string;
  spent_cents: number;
  budget_limit_cents: number;
  share_pct: number;
  is_essential: boolean;
}

export interface UpcomingItem {
  id: string;
  title: string;
  subtitle: string;
  amount_cents: number;
  kind: "invoice" | "bill" | string;
  tone: "warning" | "info" | "neutral" | string;
  badge: string;
}

export interface DashboardSummary {
  year: number;
  month: number;
  opening_balance_cents: number;
  total_income_cents: number;
  total_expense_cents: number;
  pending_income_cents: number;
  pending_expense_cents: number;
  ending_balance_cents: number;
  net_month_cents: number;
  balance_growth_pct: number;
  savings_rate_pct: number;
  total_budget_cents: number;
  income_count: number;
  expense_count: number;
  account_count: number;
  has_any_transactions: boolean;
  cash_flow_6m: MonthFlowPoint[];
  category_spending: CategorySpend[];
  recent_transactions: TransactionView[];
  upcoming_items: UpcomingItem[];
}

export interface Salary {
  id: string;
  source_name: string;
  role_label: string | null;
  amount_cents: number;
  pay_day: number;
  account_id: string | null;
  account_name: string;
  is_active: boolean;
  started_at: string;
  ended_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface GoalMovement {
  id: string;
  goal_id: string;
  goal_name: string;
  kind: "deposit" | "withdraw" | string;
  amount_cents: number;
  date: string;
  note: string | null;
  created_at: string;
}

export interface Goal {
  id: string;
  name: string;
  target_cents: number;
  current_cents: number;
  deadline: string | null;
  color: string;
  purpose: string;
  institution: string | null;
  notes: string | null;
  recent_movements: GoalMovement[];
}

export interface RecurringItem {
  id: string;
  description: string;
  amount_cents: number;
  tx_type: string;
  day_of_month: number;
  category_name: string;
  account_or_card: string;
  service_icon: string | null;
}

export interface BudgetsAndGoalsView {
  total_budget_cents: number;
  total_spent_cents: number;
  remaining_cents: number;
  recurring_monthly_cents: number;
  recurring_annual_cents: number;
  categories: CategorySpend[];
  goals: Goal[];
  recurring_items: RecurringItem[];
}

export interface NetWorthPoint {
  year: number;
  month: number;
  label: string;
  opening_cents: number;
  ending_cents: number;
  income_cents: number;
  expense_cents: number;
}

export interface IncomeSource {
  name: string;
  color: string;
  amount_cents: number;
  share_pct: number;
}

export interface ForecastMonthPoint {
  year: number;
  month: number;
  label: string;
  predicted_income_cents: number;
  salary_income_cents: number;
  extra_income_cents: number;
  predicted_expense_cents: number;
  scheduled_installments_cents: number;
  recurring_expense_cents: number;
  variable_expense_cents: number;
  predicted_net_cents: number;
  projected_balance_cents: number;
  projected_total_wealth_cents: number;
}

export interface CategoryForecast {
  category_id: string;
  name: string;
  color: string;
  avg_monthly_cents: number;
  current_month_cents: number;
  predicted_next_month_cents: number;
  trend_pct: number;
  trend_direction: "up" | "down" | "stable" | string;
}

export interface GoalForecast {
  goal_id: string;
  name: string;
  purpose: string;
  institution: string | null;
  color: string;
  current_cents: number;
  target_cents: number;
  remaining_cents: number;
  progress_pct: number;
  avg_monthly_deposit_cents: number;
  estimated_months_to_goal: number | null;
  estimated_completion_label: string | null;
}

export interface ReportsSummary {
  first_month_label: string;
  current_month_label: string;
  start_balance_cents: number;
  current_balance_cents: number;
  total_caixinhas_cents: number;
  caixinhas_deposits_month_cents: number;
  caixinhas_withdrawals_month_cents: number;
  total_wealth_cents: number;
  total_growth_cents: number;
  total_growth_pct: number;
  active_salary_monthly_cents: number;
  active_salaries_count: number;
  salary_commitment_pct: number;
  predicted_month_end_income_cents: number;
  predicted_month_end_expense_cents: number;
  predicted_month_end_balance_cents: number;
  avg_monthly_income_cents: number;
  avg_monthly_expense_cents: number;
  expense_trend_pct: number;
  net_worth_history: NetWorthPoint[];
  forecast_months: ForecastMonthPoint[];
  category_forecasts: CategoryForecast[];
  goal_forecasts: GoalForecast[];
  needs_cents: number;
  wants_cents: number;
  savings_cents: number;
  needs_pct: number;
  wants_pct: number;
  savings_pct: number;
  income_sources: IncomeSource[];
}

export interface StorageInfo {
  data_dir: string;
  active_profile_name: string;
  active_db_path: string;
  active_db_size_bytes: number;
  profile_count: number;
}
