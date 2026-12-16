use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProfileRecord {
    pub id: String,
    pub name: String,
    pub initials: String,
    pub color: String,
    #[serde(default = "default_avatar_pattern")]
    pub avatar_pattern: String,
    #[serde(default)]
    pub password_salt: Option<String>,
    #[serde(default)]
    pub password_hash: Option<String>,
    pub db_filename: String,
    pub created_at: String,
}

fn default_avatar_pattern() -> String {
    "starburst".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProfileRegistry {
    pub active_profile_id: String,
    pub theme: String,
    #[serde(default)]
    pub onboarding_completed: bool,
    pub profiles: Vec<ProfileRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProfileSummary {
    pub id: String,
    pub name: String,
    pub initials: String,
    pub color: String,
    pub avatar_pattern: String,
    pub has_password: bool,
    pub db_filename: String,
    pub db_size_bytes: u64,
    pub account_count: i64,
    pub total_balance_cents: i64,
    pub is_active: bool,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppBootstrap {
    pub theme: String,
    pub onboarding_completed: bool,
    pub active_profile_has_password: bool,
    pub active_profile_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PaymentPreferences {
    pub default_payment_method: Option<String>,
    pub default_account_id: Option<String>,
    pub default_card_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Account {
    pub id: String,
    pub name: String,
    pub account_type: String,
    pub initial_balance_cents: i64,
    pub current_balance_cents: i64,
    pub color: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreditCard {
    pub id: String,
    pub nickname: String,
    pub last4: Option<String>,
    pub limit_cents: i64,
    pub closing_day: i32,
    pub due_day: i32,
    pub color: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FutureInvoiceProjection {
    pub year: i32,
    pub month: u32,
    pub label: String,
    pub total_cents: i64,
    pub item_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CardInvoiceView {
    pub card: CreditCard,
    pub current_invoice_cents: i64,
    pub total_unpaid_cents: i64,
    pub available_limit_cents: i64,
    pub invoice_status: String,
    pub items: Vec<TransactionView>,
    pub future_projections: Vec<FutureInvoiceProjection>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Category {
    pub id: String,
    pub name: String,
    pub kind: String,
    pub color: String,
    pub budget_limit_cents: i64,
    pub is_essential: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TransactionView {
    pub id: String,
    pub tx_type: String,
    pub amount_cents: i64,
    pub description: String,
    pub date: String,
    pub category_id: Option<String>,
    pub category_name: String,
    pub category_color: String,
    pub account_id: Option<String>,
    pub account_name: String,
    pub target_account_id: Option<String>,
    pub target_account_name: Option<String>,
    pub card_id: Option<String>,
    pub card_label: Option<String>,
    pub status: String,
    pub installment_group_id: Option<String>,
    pub installment_number: Option<i32>,
    pub installment_total: Option<i32>,
    pub installment_group_total_cents: Option<i64>,
    pub installment_group_paid_count: Option<i64>,
    pub is_recurring: bool,
    pub notes: Option<String>,
    pub service_icon: Option<String>,
    pub payment_method: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct TransactionInput {
    pub tx_type: String,
    pub amount_cents: i64,
    pub description: String,
    pub date: String,
    pub category_id: Option<String>,
    pub account_id: Option<String>,
    pub target_account_id: Option<String>,
    pub card_id: Option<String>,
    pub status: String,
    pub installments: Option<i32>,
    pub is_recurring: bool,
    pub notes: Option<String>,
    pub service_icon: Option<String>,
    pub payment_method: Option<String>,
    #[serde(default)]
    pub update_all_installments: Option<bool>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct TransactionFilter {
    pub year: Option<i32>,
    pub month: Option<u32>,
    pub tx_type: Option<String>,
    pub category_id: Option<String>,
    pub account_id: Option<String>,
    pub card_id: Option<String>,
    pub payment_method: Option<String>,
    pub service_icon: Option<String>,
    pub status: Option<String>,
    pub search: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MonthFlowPoint {
    pub year: i32,
    pub month: u32,
    pub label: String,
    pub income_cents: i64,
    pub expense_cents: i64,
    pub net_cents: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CategorySpend {
    pub category_id: String,
    pub name: String,
    pub color: String,
    pub spent_cents: i64,
    pub budget_limit_cents: i64,
    pub share_pct: f64,
    pub is_essential: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpcomingItem {
    pub id: String,
    pub title: String,
    pub subtitle: String,
    pub amount_cents: i64,
    pub kind: String,
    pub tone: String,
    pub badge: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DashboardSummary {
    pub year: i32,
    pub month: u32,
    pub opening_balance_cents: i64,
    pub total_income_cents: i64,
    pub total_expense_cents: i64,
    pub pending_income_cents: i64,
    pub pending_expense_cents: i64,
    pub ending_balance_cents: i64,
    pub net_month_cents: i64,
    pub balance_growth_pct: f64,
    pub savings_rate_pct: f64,
    pub total_budget_cents: i64,
    pub income_count: i64,
    pub expense_count: i64,
    pub account_count: i64,
    pub has_any_transactions: bool,
    pub cash_flow_6m: Vec<MonthFlowPoint>,
    pub category_spending: Vec<CategorySpend>,
    pub recent_transactions: Vec<TransactionView>,
    pub upcoming_items: Vec<UpcomingItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Salary {
    pub id: String,
    pub source_name: String,
    pub role_label: Option<String>,
    pub amount_cents: i64,
    pub pay_day: i32,
    pub account_id: Option<String>,
    pub account_name: String,
    pub is_active: bool,
    pub started_at: String,
    pub ended_at: Option<String>,
    pub notes: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GoalMovement {
    pub id: String,
    pub goal_id: String,
    pub goal_name: String,
    pub kind: String,
    pub amount_cents: i64,
    pub date: String,
    pub note: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Goal {
    pub id: String,
    pub name: String,
    pub target_cents: i64,
    pub current_cents: i64,
    pub deadline: Option<String>,
    pub color: String,
    pub purpose: String,
    pub institution: Option<String>,
    pub notes: Option<String>,
    pub recent_movements: Vec<GoalMovement>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RecurringItem {
    pub id: String,
    pub description: String,
    pub amount_cents: i64,
    pub tx_type: String,
    pub day_of_month: i32,
    pub category_name: String,
    pub account_or_card: String,
    pub service_icon: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BudgetsAndGoalsView {
    pub total_budget_cents: i64,
    pub total_spent_cents: i64,
    pub remaining_cents: i64,
    pub recurring_monthly_cents: i64,
    pub recurring_annual_cents: i64,
    pub categories: Vec<CategorySpend>,
    pub goals: Vec<Goal>,
    pub recurring_items: Vec<RecurringItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetWorthPoint {
    pub year: i32,
    pub month: u32,
    pub label: String,
    pub opening_cents: i64,
    pub ending_cents: i64,
    pub income_cents: i64,
    pub expense_cents: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IncomeSource {
    pub name: String,
    pub color: String,
    pub amount_cents: i64,
    pub share_pct: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ForecastMonthPoint {
    pub year: i32,
    pub month: u32,
    pub label: String,
    pub predicted_income_cents: i64,
    pub salary_income_cents: i64,
    pub extra_income_cents: i64,
    pub predicted_expense_cents: i64,
    pub scheduled_installments_cents: i64,
    pub recurring_expense_cents: i64,
    pub variable_expense_cents: i64,
    pub predicted_net_cents: i64,
    pub projected_balance_cents: i64,
    pub projected_total_wealth_cents: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CategoryForecast {
    pub category_id: String,
    pub name: String,
    pub color: String,
    pub avg_monthly_cents: i64,
    pub current_month_cents: i64,
    pub predicted_next_month_cents: i64,
    pub trend_pct: f64,
    pub trend_direction: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GoalForecast {
    pub goal_id: String,
    pub name: String,
    pub purpose: String,
    pub institution: Option<String>,
    pub color: String,
    pub current_cents: i64,
    pub target_cents: i64,
    pub remaining_cents: i64,
    pub progress_pct: f64,
    pub avg_monthly_deposit_cents: i64,
    pub estimated_months_to_goal: Option<i32>,
    pub estimated_completion_label: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReportsSummary {
    pub first_month_label: String,
    pub current_month_label: String,
    pub start_balance_cents: i64,
    pub current_balance_cents: i64,
    pub total_caixinhas_cents: i64,
    pub caixinhas_deposits_month_cents: i64,
    pub caixinhas_withdrawals_month_cents: i64,
    pub total_wealth_cents: i64,
    pub total_growth_cents: i64,
    pub total_growth_pct: f64,
    pub active_salary_monthly_cents: i64,
    pub active_salaries_count: i64,
    pub salary_commitment_pct: f64,
    pub predicted_month_end_income_cents: i64,
    pub predicted_month_end_expense_cents: i64,
    pub predicted_month_end_balance_cents: i64,
    pub avg_monthly_income_cents: i64,
    pub avg_monthly_expense_cents: i64,
    pub expense_trend_pct: f64,
    pub net_worth_history: Vec<NetWorthPoint>,
    pub forecast_months: Vec<ForecastMonthPoint>,
    pub category_forecasts: Vec<CategoryForecast>,
    pub goal_forecasts: Vec<GoalForecast>,
    pub needs_cents: i64,
    pub wants_cents: i64,
    pub savings_cents: i64,
    pub needs_pct: f64,
    pub wants_pct: f64,
    pub savings_pct: f64,
    pub income_sources: Vec<IncomeSource>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StorageInfo {
    pub data_dir: String,
    pub active_profile_name: String,
    pub active_db_path: String,
    pub active_db_size_bytes: u64,
    pub profile_count: usize,
}
