use crate::db::{
    compute_db_total_balance, days_in_month, hash_password, make_initials, month_short_pt,
    open_and_init_profile_db, save_registry, seed_realistic_demo_data, shift_year_month,
    slugify_filename, verify_password, AppState,
};
use crate::models::{
    Account, AppBootstrap, BudgetsAndGoalsView, CardInvoiceView, Category, CategorySpend,
    CreditCard, DashboardSummary, FutureInvoiceProjection, Goal, IncomeSource, MonthFlowPoint,
    NetWorthPoint, PaymentPreferences, ProfileRecord, ProfileSummary, RecurringItem, ReportsSummary,
    StorageInfo, TransactionFilter, TransactionInput, TransactionView, UpcomingItem,
};
use chrono::{Datelike, Local, NaiveDate};
use rusqlite::{params, Connection};
use serde_json::json;
use std::collections::HashMap;
use std::fs;
use tauri::State;
use uuid::Uuid;

// =========================================================================
// BOOTSTRAP, THEME & STORAGE
// =========================================================================

#[tauri::command]
pub fn get_bootstrap(state: State<AppState>) -> Result<AppBootstrap, String> {
    let reg = state.registry.lock().map_err(|_| "Lock error".to_string())?;
    let active = reg
        .profiles
        .iter()
        .find(|p| p.id == reg.active_profile_id)
        .or_else(|| reg.profiles.first())
        .ok_or_else(|| "Perfil ativo não encontrado".to_string())?;
    Ok(AppBootstrap {
        theme: reg.theme.clone(),
        onboarding_completed: reg.onboarding_completed,
        active_profile_has_password: active.password_hash.as_ref().is_some_and(|h| !h.is_empty()),
        active_profile_id: active.id.clone(),
    })
}

#[tauri::command]
pub fn complete_onboarding(state: State<AppState>) -> Result<(), String> {
    let mut reg = state.registry.lock().map_err(|_| "Lock error".to_string())?;
    reg.onboarding_completed = true;
    save_registry(&state.data_dir, &reg)
}

#[tauri::command]
pub fn get_theme(state: State<AppState>) -> Result<String, String> {
    let reg = state.registry.lock().map_err(|_| "Lock error".to_string())?;
    Ok(reg.theme.clone())
}

#[tauri::command]
pub fn set_theme(state: State<AppState>, theme: String) -> Result<String, String> {
    let normalized = match theme.as_str() {
        "light" | "dark" | "blackout" => theme,
        _ => "dark".to_string(),
    };
    let mut reg = state.registry.lock().map_err(|_| "Lock error".to_string())?;
    reg.theme = normalized.clone();
    save_registry(&state.data_dir, &reg)?;
    Ok(normalized)
}

#[tauri::command]
pub fn get_payment_preferences(state: State<AppState>) -> Result<PaymentPreferences, String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let get_val = |k: &str| -> Option<String> {
        conn.query_row(
            "SELECT value FROM profile_settings WHERE key = ?1",
            params![k],
            |r| r.get::<_, String>(0),
        )
        .ok()
        .filter(|v| !v.trim().is_empty())
    };
    Ok(PaymentPreferences {
        default_payment_method: get_val("default_payment_method"),
        default_account_id: get_val("default_account_id"),
        default_card_id: get_val("default_card_id"),
    })
}

#[tauri::command]
pub fn set_payment_preferences(
    state: State<AppState>,
    default_payment_method: Option<String>,
    default_account_id: Option<String>,
    default_card_id: Option<String>,
) -> Result<PaymentPreferences, String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let save_key = |k: &str, v: &Option<String>| -> Result<(), String> {
        match v.as_deref().map(str::trim) {
            Some(val) if !val.is_empty() => {
                conn.execute(
                    "INSERT OR REPLACE INTO profile_settings (key, value) VALUES (?1, ?2)",
                    params![k, val],
                )
                .map_err(|e| e.to_string())?;
            }
            _ => {
                let _ = conn.execute("DELETE FROM profile_settings WHERE key = ?1", params![k]);
            }
        }
        Ok(())
    };
    save_key("default_payment_method", &default_payment_method)?;
    save_key("default_account_id", &default_account_id)?;
    save_key("default_card_id", &default_card_id)?;

    Ok(PaymentPreferences {
        default_payment_method,
        default_account_id,
        default_card_id,
    })
}

#[tauri::command]
pub fn get_storage_info(state: State<AppState>) -> Result<StorageInfo, String> {
    let reg = state.registry.lock().map_err(|_| "Lock error".to_string())?;
    let active = reg
        .profiles
        .iter()
        .find(|p| p.id == reg.active_profile_id)
        .ok_or_else(|| "Perfil ativo não encontrado".to_string())?;
    let db_path = state.profiles_dir().join(&active.db_filename);
    let size = fs::metadata(&db_path).map(|m| m.len()).unwrap_or(0);
    Ok(StorageInfo {
        data_dir: state.profiles_dir().to_string_lossy().to_string(),
        active_profile_name: active.name.clone(),
        active_db_path: db_path.to_string_lossy().to_string(),
        active_db_size_bytes: size,
        profile_count: reg.profiles.len(),
    })
}

// =========================================================================
// MULTI-PROFILE MANAGEMENT (Avatars + Optional Password Lock)
// =========================================================================

#[tauri::command]
pub fn list_profiles(state: State<AppState>) -> Result<Vec<ProfileSummary>, String> {
    let reg = state.registry.lock().map_err(|_| "Lock error".to_string())?;
    let active_conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let mut out = Vec::with_capacity(reg.profiles.len());

    for p in &reg.profiles {
        let db_path = state.profiles_dir().join(&p.db_filename);
        let size = fs::metadata(&db_path).map(|m| m.len()).unwrap_or(0);
        let is_active = p.id == reg.active_profile_id;
        let has_password = p.password_hash.as_ref().is_some_and(|h| !h.is_empty());

        let (account_count, total_balance_cents) = if is_active {
            compute_db_total_balance(&active_conn)
        } else if db_path.exists() {
            match Connection::open(&db_path) {
                Ok(c) => compute_db_total_balance(&c),
                Err(_) => (0, 0),
            }
        } else {
            (0, 0)
        };

        out.push(ProfileSummary {
            id: p.id.clone(),
            name: p.name.clone(),
            initials: p.initials.clone(),
            color: p.color.clone(),
            avatar_pattern: p.avatar_pattern.clone(),
            has_password,
            db_filename: p.db_filename.clone(),
            db_size_bytes: size,
            account_count,
            total_balance_cents,
            is_active,
            created_at: p.created_at.clone(),
        });
    }

    Ok(out)
}

#[tauri::command]
pub fn create_profile(
    state: State<AppState>,
    name: String,
    color: Option<String>,
    avatar_pattern: Option<String>,
    password: Option<String>,
    initial_balance_cents: Option<i64>,
    switch_now: Option<bool>,
) -> Result<ProfileSummary, String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err("Informe um nome para o perfil.".to_string());
    }
    let id = Uuid::new_v4().to_string();
    let initials = make_initials(trimmed);
    let color_val = color.unwrap_or_else(|| "#6C63B8".to_string());
    let pattern_val = avatar_pattern.unwrap_or_else(|| "starburst".to_string());
    let db_filename = slugify_filename(trimmed);
    let db_path = state.profiles_dir().join(&db_filename);
    let init_bal = initial_balance_cents.unwrap_or(0);
    let now = Local::now().format("%Y-%m-%d %H:%M:%S").to_string();

    let (password_salt, password_hash) = match password {
        Some(ref pw) if !pw.trim().is_empty() => {
            let salt = Uuid::new_v4().to_string();
            let h = hash_password(pw.trim(), &salt);
            (Some(salt), Some(h))
        }
        _ => (None, None),
    };
    let has_password = password_hash.is_some();

    let new_conn = open_and_init_profile_db(&db_path, init_bal)?;
    let (acc_count, bal) = compute_db_total_balance(&new_conn);

    let record = ProfileRecord {
        id: id.clone(),
        name: trimmed.to_string(),
        initials: initials.clone(),
        color: color_val.clone(),
        avatar_pattern: pattern_val.clone(),
        password_salt,
        password_hash,
        db_filename: db_filename.clone(),
        created_at: now.clone(),
    };

    let should_switch = switch_now.unwrap_or(true);
    {
        let mut reg = state.registry.lock().map_err(|_| "Lock error".to_string())?;
        reg.profiles.push(record);
        if should_switch {
            reg.active_profile_id = id.clone();
            let mut active_conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
            *active_conn = new_conn;
        }
        save_registry(&state.data_dir, &reg)?;
    }

    let size = fs::metadata(&db_path).map(|m| m.len()).unwrap_or(0);
    Ok(ProfileSummary {
        id,
        name: trimmed.to_string(),
        initials,
        color: color_val,
        avatar_pattern: pattern_val,
        has_password,
        db_filename,
        db_size_bytes: size,
        account_count: acc_count,
        total_balance_cents: bal,
        is_active: should_switch,
        created_at: now,
    })
}

#[tauri::command]
pub fn update_profile(
    state: State<AppState>,
    profile_id: String,
    name: Option<String>,
    color: Option<String>,
    avatar_pattern: Option<String>,
    password: Option<String>,
    remove_password: Option<bool>,
    initial_balance_cents: Option<i64>,
) -> Result<(), String> {
    let mut reg = state.registry.lock().map_err(|_| "Lock error".to_string())?;
    let is_active = reg.active_profile_id == profile_id;
    let prof = reg
        .profiles
        .iter_mut()
        .find(|p| p.id == profile_id)
        .ok_or_else(|| "Perfil não encontrado".to_string())?;

    if let Some(n) = name {
        let trimmed = n.trim();
        if !trimmed.is_empty() {
            prof.name = trimmed.to_string();
            prof.initials = make_initials(trimmed);
        }
    }
    if let Some(c) = color {
        prof.color = c;
    }
    if let Some(pat) = avatar_pattern {
        prof.avatar_pattern = pat;
    }
    if remove_password.unwrap_or(false) {
        prof.password_salt = None;
        prof.password_hash = None;
    } else if let Some(pw) = password {
        let trimmed = pw.trim();
        if !trimmed.is_empty() {
            let salt = Uuid::new_v4().to_string();
            let h = hash_password(trimmed, &salt);
            prof.password_salt = Some(salt);
            prof.password_hash = Some(h);
        }
    }

    if let Some(init_bal) = initial_balance_cents {
        if is_active {
            let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
            let _ = conn.execute(
                "UPDATE accounts SET initial_balance_cents = ?1 WHERE id = 'acc-principal'",
                params![init_bal],
            );
        }
    }

    save_registry(&state.data_dir, &reg)
}

#[tauri::command]
pub fn verify_profile_password(
    state: State<AppState>,
    profile_id: String,
    password: String,
) -> Result<bool, String> {
    let reg = state.registry.lock().map_err(|_| "Lock error".to_string())?;
    let target = reg
        .profiles
        .iter()
        .find(|p| p.id == profile_id)
        .ok_or_else(|| "Perfil não encontrado".to_string())?;
    Ok(verify_password(
        password.trim(),
        target.password_salt.as_deref(),
        target.password_hash.as_deref(),
    ))
}

#[tauri::command]
pub fn switch_profile(
    state: State<AppState>,
    profile_id: String,
    password: Option<String>,
) -> Result<String, String> {
    let mut reg = state.registry.lock().map_err(|_| "Lock error".to_string())?;
    let target = reg
        .profiles
        .iter()
        .find(|p| p.id == profile_id)
        .cloned()
        .ok_or_else(|| "Perfil não encontrado".to_string())?;

    let has_pw = target.password_hash.as_ref().is_some_and(|h| !h.is_empty());
    if has_pw {
        let provided = password.as_deref().unwrap_or("").trim();
        if !verify_password(
            provided,
            target.password_salt.as_deref(),
            target.password_hash.as_deref(),
        ) {
            return Err("Senha incorreta para este perfil.".to_string());
        }
    }

    let db_path = state.profiles_dir().join(&target.db_filename);
    let new_conn = open_and_init_profile_db(&db_path, 0)?;

    {
        let mut active_conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
        *active_conn = new_conn;
    }

    reg.active_profile_id = target.id.clone();
    save_registry(&state.data_dir, &reg)?;
    Ok(target.id)
}

#[tauri::command]
pub fn delete_profile(state: State<AppState>, profile_id: String) -> Result<(), String> {
    let mut reg = state.registry.lock().map_err(|_| "Lock error".to_string())?;
    if reg.profiles.len() <= 1 {
        return Err("Você precisa manter pelo menos 1 perfil ativo.".to_string());
    }
    let idx = reg
        .profiles
        .iter()
        .position(|p| p.id == profile_id)
        .ok_or_else(|| "Perfil não encontrado".to_string())?;
    let removed = reg.profiles.remove(idx);

    if reg.active_profile_id == removed.id {
        let next = reg.profiles[0].clone();
        let next_path = state.profiles_dir().join(&next.db_filename);
        let next_conn = open_and_init_profile_db(&next_path, 0)?;
        let mut active_conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
        *active_conn = next_conn;
        reg.active_profile_id = next.id;
    }

    save_registry(&state.data_dir, &reg)?;
    let removed_path = state.profiles_dir().join(&removed.db_filename);
    let _ = fs::remove_file(&removed_path);
    let _ = fs::remove_file(removed_path.with_extension("db-wal"));
    let _ = fs::remove_file(removed_path.with_extension("db-shm"));
    Ok(())
}

#[tauri::command]
pub fn seed_demo_data(state: State<AppState>) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    seed_realistic_demo_data(&conn)
}

// =========================================================================
// ACCOUNTS & CATEGORIES
// =========================================================================

#[tauri::command]
pub fn list_accounts(state: State<AppState>) -> Result<Vec<Account>, String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, name, account_type, initial_balance_cents, color, created_at FROM accounts ORDER BY created_at ASC")
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map([], |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, String>(2)?,
                r.get::<_, i64>(3)?,
                r.get::<_, String>(4)?,
                r.get::<_, String>(5)?,
            ))
        })
        .map_err(|e| e.to_string())?;

    let mut accounts = Vec::new();
    for row in rows {
        let (id, name, account_type, init_bal, color, created_at) = row.map_err(|e| e.to_string())?;
        let inc: i64 = conn
            .query_row(
                "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE account_id = ?1 AND tx_type = 'income' AND status = 'paid'",
                params![&id],
                |r| r.get(0),
            )
            .unwrap_or(0);
        let exp: i64 = conn
            .query_row(
                "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE account_id = ?1 AND tx_type = 'expense' AND status = 'paid'",
                params![&id],
                |r| r.get(0),
            )
            .unwrap_or(0);
        let t_out: i64 = conn
            .query_row(
                "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE account_id = ?1 AND tx_type = 'transfer' AND status = 'paid'",
                params![&id],
                |r| r.get(0),
            )
            .unwrap_or(0);
        let t_in: i64 = conn
            .query_row(
                "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE target_account_id = ?1 AND tx_type = 'transfer' AND status = 'paid'",
                params![&id],
                |r| r.get(0),
            )
            .unwrap_or(0);

        accounts.push(Account {
            id,
            name,
            account_type,
            initial_balance_cents: init_bal,
            current_balance_cents: init_bal + inc - exp - t_out + t_in,
            color,
            created_at,
        });
    }
    Ok(accounts)
}

#[tauri::command]
pub fn create_account(
    state: State<AppState>,
    name: String,
    account_type: String,
    initial_balance_cents: i64,
    color: Option<String>,
) -> Result<Account, String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err("Informe o nome da conta.".to_string());
    }
    let id = Uuid::new_v4().to_string();
    let now = Local::now().format("%Y-%m-%d %H:%M:%S").to_string();
    let col = color.unwrap_or_else(|| "#10B981".to_string());
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    conn.execute(
        "INSERT INTO accounts (id, name, account_type, initial_balance_cents, color, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![&id, trimmed, &account_type, initial_balance_cents, &col, &now],
    )
    .map_err(|e| e.to_string())?;

    Ok(Account {
        id,
        name: trimmed.to_string(),
        account_type,
        initial_balance_cents,
        current_balance_cents: initial_balance_cents,
        color: col,
        created_at: now,
    })
}

#[tauri::command]
pub fn delete_account(state: State<AppState>, id: String) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    conn.execute("DELETE FROM accounts WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn list_categories(state: State<AppState>) -> Result<Vec<Category>, String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, name, kind, color, budget_limit_cents, is_essential FROM categories ORDER BY kind ASC, CASE WHEN name = 'Outros' THEN 1 ELSE 0 END, name ASC")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| {
            Ok(Category {
                id: r.get(0)?,
                name: r.get(1)?,
                kind: r.get(2)?,
                color: r.get(3)?,
                budget_limit_cents: r.get(4)?,
                is_essential: r.get::<_, i64>(5)? != 0,
            })
        })
        .map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    for r in rows {
        out.push(r.map_err(|e| e.to_string())?);
    }
    Ok(out)
}

#[tauri::command]
pub fn create_category(
    state: State<AppState>,
    name: String,
    kind: String,
    color: String,
    budget_limit_cents: i64,
    is_essential: bool,
) -> Result<Category, String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err("Informe o nome da categoria.".to_string());
    }
    let id = Uuid::new_v4().to_string();
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    conn.execute(
        "INSERT INTO categories (id, name, kind, color, budget_limit_cents, is_essential) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![&id, trimmed, &kind, &color, budget_limit_cents, if is_essential { 1 } else { 0 }],
    )
    .map_err(|e| e.to_string())?;
    Ok(Category {
        id,
        name: trimmed.to_string(),
        kind,
        color,
        budget_limit_cents,
        is_essential,
    })
}

#[tauri::command]
pub fn delete_category(state: State<AppState>, id: String) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    conn.execute("DELETE FROM categories WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn update_category_budget(
    state: State<AppState>,
    category_id: String,
    budget_limit_cents: i64,
) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    conn.execute(
        "UPDATE categories SET budget_limit_cents = ?1 WHERE id = ?2",
        params![budget_limit_cents.max(0), category_id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

// =========================================================================
// TRANSACTIONS
// =========================================================================

fn query_transactions(
    conn: &Connection,
    where_clause: &str,
    limit: Option<i64>,
) -> Result<Vec<TransactionView>, String> {
    let limit_sql = limit.map(|l| format!(" LIMIT {l}")).unwrap_or_default();
    let sql = format!(
        "SELECT
            t.id, t.tx_type, t.amount_cents, t.description, t.date,
            t.category_id, COALESCE(c.name, CASE WHEN t.tx_type='transfer' THEN 'Transferência' ELSE 'Outros' END),
            COALESCE(c.color, '#94A3B8'),
            t.account_id, COALESCE(a.name, ''),
            t.target_account_id, ta.name,
            t.card_id,
            CASE WHEN crd.id IS NOT NULL THEN
                CASE WHEN crd.last4 IS NOT NULL AND crd.last4 != '' THEN crd.nickname || ' •• ' || crd.last4 ELSE crd.nickname END
            ELSE NULL END,
            t.status, t.installment_group_id, t.installment_number, t.installment_total,
            CASE WHEN t.installment_group_id IS NOT NULL THEN
                (SELECT COALESCE(SUM(g.amount_cents), 0) FROM transactions g WHERE g.installment_group_id = t.installment_group_id)
            ELSE NULL END,
            CASE WHEN t.installment_group_id IS NOT NULL THEN
                (SELECT COUNT(*) FROM transactions g WHERE g.installment_group_id = t.installment_group_id AND g.status = 'paid')
            ELSE NULL END,
            t.is_recurring, t.notes, t.service_icon, t.payment_method, t.created_at
         FROM transactions t
         LEFT JOIN categories c ON t.category_id = c.id
         LEFT JOIN accounts a ON t.account_id = a.id
         LEFT JOIN accounts ta ON t.target_account_id = ta.id
         LEFT JOIN cards crd ON t.card_id = crd.id
         {where_clause}
         ORDER BY t.date DESC, t.created_at DESC
         {limit_sql}"
    );

    let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |r| {
            let acc_name: String = r.get(9)?;
            let card_lbl: Option<String> = r.get(13)?;
            let target_name: Option<String> = r.get(11)?;
            let display_acc = if let Some(ref cl) = card_lbl {
                cl.clone()
            } else if let Some(ref tn) = target_name {
                format!("{acc_name} → {tn}")
            } else if !acc_name.is_empty() {
                acc_name
            } else {
                "Conta Principal".to_string()
            };

            Ok(TransactionView {
                id: r.get(0)?,
                tx_type: r.get(1)?,
                amount_cents: r.get(2)?,
                description: r.get(3)?,
                date: r.get(4)?,
                category_id: r.get(5)?,
                category_name: r.get(6)?,
                category_color: r.get(7)?,
                account_id: r.get(8)?,
                account_name: display_acc,
                target_account_id: r.get(10)?,
                target_account_name: target_name,
                card_id: r.get(12)?,
                card_label: card_lbl,
                status: r.get(14)?,
                installment_group_id: r.get(15)?,
                installment_number: r.get(16)?,
                installment_total: r.get(17)?,
                installment_group_total_cents: r.get(18)?,
                installment_group_paid_count: r.get(19)?,
                is_recurring: r.get::<_, i64>(20)? != 0,
                notes: r.get(21)?,
                service_icon: r.get(22)?,
                payment_method: r.get(23)?,
                created_at: r.get(24)?,
            })
        })
        .map_err(|e| e.to_string())?;

    let mut out = Vec::new();
    for r in rows {
        out.push(r.map_err(|e| e.to_string())?);
    }
    Ok(out)
}

#[tauri::command]
pub fn list_transactions(
    state: State<AppState>,
    filter: TransactionFilter,
) -> Result<Vec<TransactionView>, String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let mut conds: Vec<String> = Vec::new();

    if let (Some(y), Some(m)) = (filter.year, filter.month) {
        let ym = format!("{y:04}-{m:02}");
        conds.push(format!("substr(t.date, 1, 7) = '{ym}'"));
    }
    if let Some(ref tt) = filter.tx_type {
        if matches!(tt.as_str(), "income" | "expense" | "transfer") {
            conds.push(format!("t.tx_type = '{tt}'"));
        }
    }
    if let Some(ref cid) = filter.category_id {
        if !cid.is_empty() {
            let safe = cid.replace('\'', "''");
            conds.push(format!("t.category_id = '{safe}'"));
        }
    }
    if let Some(ref aid) = filter.account_id {
        if !aid.is_empty() {
            let safe = aid.replace('\'', "''");
            conds.push(format!(
                "(t.account_id = '{safe}' OR t.target_account_id = '{safe}')"
            ));
        }
    }
    if let Some(ref card_id) = filter.card_id {
        if !card_id.is_empty() {
            let safe = card_id.replace('\'', "''");
            conds.push(format!("t.card_id = '{safe}'"));
        }
    }
    if let Some(ref pm) = filter.payment_method {
        if !pm.is_empty() {
            let safe = pm.replace('\'', "''");
            conds.push(format!("t.payment_method = '{safe}'"));
        }
    }
    if let Some(ref svc) = filter.service_icon {
        if !svc.is_empty() {
            let safe = svc.replace('\'', "''");
            conds.push(format!("t.service_icon = '{safe}'"));
        }
    }
    if let Some(ref st) = filter.status {
        if matches!(st.as_str(), "paid" | "pending") {
            conds.push(format!("t.status = '{st}'"));
        }
    }

    let where_clause = if conds.is_empty() {
        String::new()
    } else {
        format!("WHERE {}", conds.join(" AND "))
    };

    let mut items = query_transactions(&conn, &where_clause, None)?;
    if let Some(ref q) = filter.search {
        let q_low = q.trim().to_lowercase();
        if !q_low.is_empty() {
            items.retain(|t| {
                t.description.to_lowercase().contains(&q_low)
                    || t.category_name.to_lowercase().contains(&q_low)
                    || t.account_name.to_lowercase().contains(&q_low)
                    || t.notes
                        .as_deref()
                        .unwrap_or("")
                        .to_lowercase()
                        .contains(&q_low)
                    || t.service_icon
                        .as_deref()
                        .unwrap_or("")
                        .to_lowercase()
                        .contains(&q_low)
                    || t.payment_method
                        .as_deref()
                        .unwrap_or("")
                        .to_lowercase()
                        .contains(&q_low)
            });
        }
    }

    Ok(items)
}

#[tauri::command]
pub fn create_transaction(
    state: State<AppState>,
    input: TransactionInput,
) -> Result<Vec<String>, String> {
    if input.amount_cents <= 0 {
        return Err("O valor do lançamento deve ser maior que zero.".to_string());
    }
    let desc = input.description.trim();
    if desc.is_empty() {
        return Err("Informe uma descrição para o lançamento.".to_string());
    }

    let base_date = NaiveDate::parse_from_str(&input.date, "%Y-%m-%d")
        .map_err(|_| "Data inválida (use AAAA-MM-DD).".to_string())?;
    let now = Local::now().format("%Y-%m-%d %H:%M:%S").to_string();
    let total_inst = input.installments.unwrap_or(1).clamp(1, 48);
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;

    let mut created_ids = Vec::new();
    let group_id = if total_inst > 1 {
        Some(Uuid::new_v4().to_string())
    } else {
        None
    };

    let per_inst = input.amount_cents / (total_inst as i64);
    let remainder = input.amount_cents % (total_inst as i64);

    for i in 0..total_inst {
        let (y, m) = shift_year_month(base_date.year(), base_date.month(), i);
        let d = base_date.day().min(days_in_month(y, m));
        let dt_str = format!("{y:04}-{m:02}-{d:02}");
        let id = Uuid::new_v4().to_string();
        let amt = if i == 0 { per_inst + remainder } else { per_inst };
        let status = if i > 0 {
            "pending".to_string()
        } else {
            input.status.clone()
        };

        conn.execute(
            "INSERT INTO transactions (
                id, tx_type, amount_cents, description, date, category_id, account_id,
                target_account_id, card_id, status, installment_group_id, installment_number,
                installment_total, is_recurring, notes, service_icon, payment_method, created_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18)",
            params![
                &id,
                &input.tx_type,
                amt,
                desc,
                dt_str,
                &input.category_id,
                &input.account_id,
                &input.target_account_id,
                &input.card_id,
                status,
                &group_id,
                if total_inst > 1 { Some(i + 1) } else { None },
                if total_inst > 1 { Some(total_inst) } else { None },
                if input.is_recurring { 1 } else { 0 },
                &input.notes,
                &input.service_icon,
                &input.payment_method,
                &now
            ],
        )
        .map_err(|e| format!("Erro salvando lançamento: {e}"))?;

        created_ids.push(id);
    }

    Ok(created_ids)
}

#[tauri::command]
pub fn update_transaction(
    state: State<AppState>,
    id: String,
    input: TransactionInput,
) -> Result<(), String> {
    if input.amount_cents <= 0 {
        return Err("O valor do lançamento deve ser maior que zero.".to_string());
    }
    let desc = input.description.trim();
    if desc.is_empty() {
        return Err("Informe uma descrição para o lançamento.".to_string());
    }
    let input_date = NaiveDate::parse_from_str(&input.date, "%Y-%m-%d")
        .map_err(|_| "Data inválida (use AAAA-MM-DD).".to_string())?;

    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;

    // Inspect existing transaction to support full installment editing
    let existing: (Option<String>, Option<i32>, Option<i32>, String) = conn
        .query_row(
            "SELECT installment_group_id, installment_number, installment_total, created_at
             FROM transactions WHERE id = ?1",
            params![&id],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)),
        )
        .map_err(|_| "Lançamento não encontrado.".to_string())?;

    let (old_group_id, old_inst_num, old_inst_total, old_created_at) = existing;
    let current_total = old_inst_total.unwrap_or(1).max(1);
    let desired_total = input.installments.unwrap_or(current_total).clamp(1, 48);
    let wants_group_rebuild =
        desired_total != current_total || (input.update_all_installments.unwrap_or(false) && old_group_id.is_some());

    if wants_group_rebuild {
        // Collect existing statuses and base date (1st installment date if editing an existing group)
        let mut old_statuses: HashMap<i32, String> = HashMap::new();
        let mut base_date = input_date;

        if let Some(ref gid) = old_group_id {
            let mut st_stmt = conn
                .prepare("SELECT installment_number, status, date FROM transactions WHERE installment_group_id = ?1 ORDER BY installment_number ASC")
                .map_err(|e| e.to_string())?;
            let rows = st_stmt
                .query_map(params![gid], |r| {
                    Ok((
                        r.get::<_, Option<i32>>(0)?.unwrap_or(1),
                        r.get::<_, String>(1)?,
                        r.get::<_, String>(2)?,
                    ))
                })
                .map_err(|e| e.to_string())?;
            let mut first_date_found: Option<NaiveDate> = None;
            for row in rows.flatten() {
                old_statuses.insert(row.0, row.1);
                if first_date_found.is_none() {
                    if let Ok(d) = NaiveDate::parse_from_str(&row.2, "%Y-%m-%d") {
                        first_date_found = Some(d);
                    }
                }
            }
            // If user is editing installment 1, allow shifting start date; otherwise anchor on 1st installment
            if old_inst_num.unwrap_or(1) > 1 {
                if let Some(fd) = first_date_found {
                    base_date = fd;
                }
            }
            conn.execute("DELETE FROM transactions WHERE installment_group_id = ?1", params![gid])
                .map_err(|e| format!("Erro atualizando parcelas: {e}"))?;
        } else {
            conn.execute("DELETE FROM transactions WHERE id = ?1", params![&id])
                .map_err(|e| format!("Erro atualizando lançamento: {e}"))?;
        }

        let new_group_id = if desired_total > 1 {
            Some(old_group_id.unwrap_or_else(|| Uuid::new_v4().to_string()))
        } else {
            None
        };

        let per_inst = input.amount_cents / (desired_total as i64);
        let remainder = input.amount_cents % (desired_total as i64);

        for i in 0..desired_total {
            let inst_num = i + 1;
            let (y, m) = shift_year_month(base_date.year(), base_date.month(), i);
            let d = base_date.day().min(days_in_month(y, m));
            let dt_str = format!("{y:04}-{m:02}-{d:02}");
            let row_id = if i == 0 && desired_total == 1 {
                id.clone()
            } else {
                Uuid::new_v4().to_string()
            };
            let amt = if i == 0 { per_inst + remainder } else { per_inst };
            let status = if Some(inst_num) == old_inst_num || desired_total == 1 {
                input.status.clone()
            } else if let Some(prev) = old_statuses.get(&inst_num) {
                prev.clone()
            } else if i == 0 {
                input.status.clone()
            } else {
                "pending".to_string()
            };

            conn.execute(
                "INSERT INTO transactions (
                    id, tx_type, amount_cents, description, date, category_id, account_id,
                    target_account_id, card_id, status, installment_group_id, installment_number,
                    installment_total, is_recurring, notes, service_icon, payment_method, created_at
                 ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18)",
                params![
                    &row_id,
                    &input.tx_type,
                    amt,
                    desc,
                    dt_str,
                    &input.category_id,
                    &input.account_id,
                    &input.target_account_id,
                    &input.card_id,
                    status,
                    &new_group_id,
                    if desired_total > 1 { Some(inst_num) } else { None },
                    if desired_total > 1 { Some(desired_total) } else { None },
                    if input.is_recurring { 1 } else { 0 },
                    &input.notes,
                    &input.service_icon,
                    &input.payment_method,
                    &old_created_at
                ],
            )
            .map_err(|e| format!("Erro recriando parcelas: {e}"))?;
        }
        return Ok(());
    }

    let updated = conn
        .execute(
            "UPDATE transactions
             SET tx_type = ?1, amount_cents = ?2, description = ?3, date = ?4,
                 category_id = ?5, account_id = ?6, target_account_id = ?7,
                 card_id = ?8, status = ?9, is_recurring = ?10, notes = ?11,
                 service_icon = ?12, payment_method = ?13
             WHERE id = ?14",
            params![
                &input.tx_type,
                input.amount_cents,
                desc,
                &input.date,
                &input.category_id,
                &input.account_id,
                &input.target_account_id,
                &input.card_id,
                &input.status,
                if input.is_recurring { 1 } else { 0 },
                &input.notes,
                &input.service_icon,
                &input.payment_method,
                &id
            ],
        )
        .map_err(|e| format!("Erro atualizando lançamento: {e}"))?;
    if updated == 0 {
        return Err("Lançamento não encontrado.".to_string());
    }
    Ok(())
}

#[tauri::command]
pub fn toggle_transaction_status(state: State<AppState>, id: String) -> Result<String, String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let current: String = conn
        .query_row("SELECT status FROM transactions WHERE id = ?1", params![&id], |r| r.get(0))
        .map_err(|_| "Lançamento não encontrado".to_string())?;
    let next = if current == "paid" { "pending" } else { "paid" };
    conn.execute("UPDATE transactions SET status = ?1 WHERE id = ?2", params![next, &id])
        .map_err(|e| e.to_string())?;
    Ok(next.to_string())
}

#[tauri::command]
pub fn delete_transaction(state: State<AppState>, id: String) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    conn.execute("DELETE FROM transactions WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

// =========================================================================
// DASHBOARD SUMMARY (Real-time paid-status calculations + pending figures)
// =========================================================================

#[tauri::command]
pub fn get_dashboard_summary(
    state: State<AppState>,
    year: i32,
    month: u32,
) -> Result<DashboardSummary, String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let month_prefix = format!("{year:04}-{month:02}");
    let first_day = format!("{year:04}-{month:02}-01");

    let has_any_transactions: bool = conn
        .query_row("SELECT COUNT(*) FROM transactions", [], |r| r.get::<_, i64>(0))
        .unwrap_or(0)
        > 0;

    let account_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM accounts", [], |r| r.get(0))
        .unwrap_or(0);

    let init_sum: i64 = conn
        .query_row("SELECT COALESCE(SUM(initial_balance_cents), 0) FROM accounts", [], |r| r.get(0))
        .unwrap_or(0);

    // Opening balance on Day 1 = initial balances + PAID income before month - PAID expenses before month
    let prior_inc: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE tx_type = 'income' AND status = 'paid' AND date < ?1",
            params![&first_day],
            |r| r.get(0),
        )
        .unwrap_or(0);
    let prior_exp: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE tx_type = 'expense' AND status = 'paid' AND date < ?1",
            params![&first_day],
            |r| r.get(0),
        )
        .unwrap_or(0);
    let opening_balance_cents = init_sum + prior_inc - prior_exp;

    // PAID totals in this month (updates immediately when toggling status!)
    let (total_income_cents, income_count): (i64, i64) = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_cents), 0), COUNT(*) FROM transactions WHERE tx_type = 'income' AND status = 'paid' AND substr(date, 1, 7) = ?1",
            params![&month_prefix],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .unwrap_or((0, 0));

    let (total_expense_cents, expense_count): (i64, i64) = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_cents), 0), COUNT(*) FROM transactions WHERE tx_type = 'expense' AND status = 'paid' AND substr(date, 1, 7) = ?1",
            params![&month_prefix],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .unwrap_or((0, 0));

    // Pending totals in this month
    let pending_income_cents: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE tx_type = 'income' AND status != 'paid' AND substr(date, 1, 7) = ?1",
            params![&month_prefix],
            |r| r.get(0),
        )
        .unwrap_or(0);
    let pending_expense_cents: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE tx_type = 'expense' AND status != 'paid' AND substr(date, 1, 7) = ?1",
            params![&month_prefix],
            |r| r.get(0),
        )
        .unwrap_or(0);

    let net_month_cents = total_income_cents - total_expense_cents;
    let ending_balance_cents = opening_balance_cents + net_month_cents;

    let balance_growth_pct = if opening_balance_cents.abs() > 0 {
        (net_month_cents as f64 / opening_balance_cents.abs() as f64) * 100.0
    } else if net_month_cents > 0 {
        100.0
    } else {
        0.0
    };

    let savings_rate_pct = if total_income_cents > 0 {
        (net_month_cents as f64 / total_income_cents as f64) * 100.0
    } else {
        0.0
    };

    let total_budget_cents: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(budget_limit_cents), 0) FROM categories WHERE kind = 'expense'",
            [],
            |r| r.get(0),
        )
        .unwrap_or(0);

    // 6-Month Cash Flow (paid transactions)
    let mut cash_flow_6m = Vec::with_capacity(6);
    for offset in (0..6).rev() {
        let (y, m) = shift_year_month(year, month, -(offset as i32));
        let pref = format!("{y:04}-{m:02}");
        let inc: i64 = conn
            .query_row(
                "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE tx_type = 'income' AND status = 'paid' AND substr(date, 1, 7) = ?1",
                params![&pref],
                |r| r.get(0),
            )
            .unwrap_or(0);
        let exp: i64 = conn
            .query_row(
                "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE tx_type = 'expense' AND status = 'paid' AND substr(date, 1, 7) = ?1",
                params![&pref],
                |r| r.get(0),
            )
            .unwrap_or(0);
        cash_flow_6m.push(MonthFlowPoint {
            year: y,
            month: m,
            label: month_short_pt(m).to_string(),
            income_cents: inc,
            expense_cents: exp,
            net_cents: inc - exp,
        });
    }

    // Category Spending Breakdown (paid expenses)
    let mut cat_stmt = conn
        .prepare(
            "SELECT c.id, c.name, c.color, c.budget_limit_cents, c.is_essential,
                    COALESCE(SUM(t.amount_cents), 0) as spent
             FROM categories c
             LEFT JOIN transactions t ON t.category_id = c.id
                AND t.tx_type = 'expense' AND t.status = 'paid' AND substr(t.date, 1, 7) = ?1
             WHERE c.kind = 'expense'
             GROUP BY c.id
             HAVING spent > 0
             ORDER BY spent DESC",
        )
        .map_err(|e| e.to_string())?;

    let cat_rows = cat_stmt
        .query_map(params![&month_prefix], |r| {
            let spent: i64 = r.get(5)?;
            let share = if total_expense_cents > 0 {
                (spent as f64 / total_expense_cents as f64) * 100.0
            } else {
                0.0
            };
            Ok(CategorySpend {
                category_id: r.get(0)?,
                name: r.get(1)?,
                color: r.get(2)?,
                spent_cents: spent,
                budget_limit_cents: r.get(3)?,
                share_pct: share,
                is_essential: r.get::<_, i64>(4)? != 0,
            })
        })
        .map_err(|e| e.to_string())?;

    let mut category_spending = Vec::new();
    for r in cat_rows {
        category_spending.push(r.map_err(|e| e.to_string())?);
    }

    let recent_transactions = query_transactions(
        &conn,
        &format!("WHERE substr(t.date, 1, 7) = '{month_prefix}'"),
        Some(5),
    )?;

    let mut upcoming_items = Vec::new();

    let mut card_stmt = conn
        .prepare("SELECT id, nickname, last4, closing_day, due_day FROM cards ORDER BY due_day ASC")
        .map_err(|e| e.to_string())?;
    let cards_iter = card_stmt
        .query_map([], |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, Option<String>>(2)?,
                r.get::<_, i32>(3)?,
                r.get::<_, i32>(4)?,
            ))
        })
        .map_err(|e| e.to_string())?;

    for cr in cards_iter {
        let (cid, nick, last4, close_d, due_d) = cr.map_err(|e| e.to_string())?;
        let inv_total: i64 = conn
            .query_row(
                "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE card_id = ?1 AND substr(date, 1, 7) = ?2 AND status = 'pending'",
                params![&cid, &month_prefix],
                |r| r.get(0),
            )
            .unwrap_or(0);
        if inv_total > 0 {
            let label = match last4 {
                Some(ref l4) if !l4.is_empty() => format!("Fatura {nick} •• {l4}"),
                _ => format!("Fatura {nick}"),
            };
            upcoming_items.push(UpcomingItem {
                id: cid,
                title: label,
                subtitle: format!("Fecha dia {close_d:02} · Vence dia {due_d:02} {}", month_short_pt(month)),
                amount_cents: inv_total,
                kind: "invoice".to_string(),
                tone: "warning".to_string(),
                badge: "Fatura".to_string(),
            });
        }
    }

    let mut bill_stmt = conn
        .prepare(
            "SELECT id, description, date, amount_cents FROM transactions
             WHERE tx_type = 'expense' AND card_id IS NULL AND status = 'pending'
               AND substr(date, 1, 7) = ?1
             ORDER BY date ASC LIMIT 4",
        )
        .map_err(|e| e.to_string())?;
    let bills = bill_stmt
        .query_map(params![&month_prefix], |r| {
            let dt: String = r.get(2)?;
            let day = dt.get(8..10).unwrap_or("--");
            Ok(UpcomingItem {
                id: r.get(0)?,
                title: r.get(1)?,
                subtitle: format!("Vence dia {day} {}", month_short_pt(month)),
                amount_cents: r.get(3)?,
                kind: "bill".to_string(),
                tone: "neutral".to_string(),
                badge: "Pendente".to_string(),
            })
        })
        .map_err(|e| e.to_string())?;
    for b in bills {
        upcoming_items.push(b.map_err(|e| e.to_string())?);
    }

    Ok(DashboardSummary {
        year,
        month,
        opening_balance_cents,
        total_income_cents,
        total_expense_cents,
        pending_income_cents,
        pending_expense_cents,
        ending_balance_cents,
        net_month_cents,
        balance_growth_pct,
        savings_rate_pct,
        total_budget_cents,
        income_count,
        expense_count,
        account_count,
        has_any_transactions,
        cash_flow_6m,
        category_spending,
        recent_transactions,
        upcoming_items,
    })
}

// =========================================================================
// CREDIT CARDS & INVOICES
// =========================================================================

#[tauri::command]
pub fn create_card(
    state: State<AppState>,
    nickname: String,
    last4: Option<String>,
    limit_cents: i64,
    closing_day: i32,
    due_day: i32,
    color: Option<String>,
) -> Result<CreditCard, String> {
    let nick = nickname.trim();
    if nick.is_empty() {
        return Err("Informe um apelido para o cartão.".to_string());
    }
    let clean_last4 = last4.and_then(|s| {
        let digits: String = s.chars().filter(|c| c.is_ascii_digit()).collect();
        if digits.is_empty() {
            None
        } else {
            let len = digits.len();
            Some(digits[len.saturating_sub(4)..].to_string())
        }
    });

    let id = Uuid::new_v4().to_string();
    let now = Local::now().format("%Y-%m-%d %H:%M:%S").to_string();
    let col = color.unwrap_or_else(|| "#7C3AED".to_string());
    let c_day = closing_day.clamp(1, 31);
    let d_day = due_day.clamp(1, 31);

    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    conn.execute(
        "INSERT INTO cards (id, nickname, last4, limit_cents, closing_day, due_day, color, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
        params![&id, nick, &clean_last4, limit_cents.max(0), c_day, d_day, &col, &now],
    )
    .map_err(|e| e.to_string())?;

    Ok(CreditCard {
        id,
        nickname: nick.to_string(),
        last4: clean_last4,
        limit_cents: limit_cents.max(0),
        closing_day: c_day,
        due_day: d_day,
        color: col,
        created_at: now,
    })
}

#[tauri::command]
pub fn delete_card(state: State<AppState>, id: String) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    conn.execute("DELETE FROM cards WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn list_cards_with_invoices(
    state: State<AppState>,
    year: i32,
    month: u32,
) -> Result<Vec<CardInvoiceView>, String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let month_prefix = format!("{year:04}-{month:02}");
    let today = Local::now().date_naive();

    let mut stmt = conn
        .prepare("SELECT id, nickname, last4, limit_cents, closing_day, due_day, color, created_at FROM cards ORDER BY created_at ASC")
        .map_err(|e| e.to_string())?;

    let cards: Vec<CreditCard> = stmt
        .query_map([], |r| {
            Ok(CreditCard {
                id: r.get(0)?,
                nickname: r.get(1)?,
                last4: r.get(2)?,
                limit_cents: r.get(3)?,
                closing_day: r.get(4)?,
                due_day: r.get(5)?,
                color: r.get(6)?,
                created_at: r.get(7)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    let mut views = Vec::new();
    for card in cards {
        let safe_id = card.id.replace('\'', "''");
        let items = query_transactions(
            &conn,
            &format!("WHERE t.card_id = '{safe_id}' AND substr(t.date, 1, 7) = '{month_prefix}'"),
            None,
        )?;
        let current_invoice_cents: i64 = items.iter().map(|i| i.amount_cents).sum();
        let unpaid_this_month: i64 = items
            .iter()
            .filter(|i| i.status != "paid")
            .map(|i| i.amount_cents)
            .sum();

        let total_unpaid_cents: i64 = conn
            .query_row(
                "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE card_id = ?1 AND status != 'paid'",
                params![&card.id],
                |r| r.get(0),
            )
            .unwrap_or(0);

        let available_limit_cents = (card.limit_cents - total_unpaid_cents).max(0);

        let invoice_status = if current_invoice_cents == 0 {
            "open".to_string()
        } else if unpaid_this_month == 0 {
            "paid".to_string()
        } else if today.year() > year
            || (today.year() == year && today.month() > month)
            || (today.year() == year
                && today.month() == month
                && today.day() as i32 >= card.closing_day)
        {
            "closed".to_string()
        } else {
            "open".to_string()
        };

        let mut future_projections = Vec::new();
        for f_off in 1..=3 {
            let (fy, fm) = shift_year_month(year, month, f_off);
            let f_pref = format!("{fy:04}-{fm:02}");
            let (tot, cnt): (i64, i64) = conn
                .query_row(
                    "SELECT COALESCE(SUM(amount_cents), 0), COUNT(*) FROM transactions WHERE card_id = ?1 AND substr(date, 1, 7) = ?2",
                    params![&card.id, &f_pref],
                    |r| Ok((r.get(0)?, r.get(1)?)),
                )
                .unwrap_or((0, 0));
            future_projections.push(FutureInvoiceProjection {
                year: fy,
                month: fm,
                label: format!("{} {}", month_short_pt(fm), fy),
                total_cents: tot,
                item_count: cnt,
            });
        }

        views.push(CardInvoiceView {
            card,
            current_invoice_cents,
            total_unpaid_cents,
            available_limit_cents,
            invoice_status,
            items,
            future_projections,
        });
    }

    Ok(views)
}

#[tauri::command]
pub fn pay_card_invoice(
    state: State<AppState>,
    card_id: String,
    year: i32,
    month: u32,
    account_id: Option<String>,
) -> Result<usize, String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let month_prefix = format!("{year:04}-{month:02}");
    let updated = conn
        .execute(
            "UPDATE transactions SET status = 'paid', account_id = COALESCE(?1, account_id)
             WHERE card_id = ?2 AND substr(date, 1, 7) = ?3 AND status != 'paid'",
            params![account_id, card_id, month_prefix],
        )
        .map_err(|e| e.to_string())?;
    Ok(updated)
}

// =========================================================================
// BUDGETS, GOALS & RECURRING
// =========================================================================

#[tauri::command]
pub fn get_budgets_and_goals(
    state: State<AppState>,
    year: i32,
    month: u32,
) -> Result<BudgetsAndGoalsView, String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let month_prefix = format!("{year:04}-{month:02}");

    let mut cat_stmt = conn
        .prepare(
            "SELECT c.id, c.name, c.color, c.budget_limit_cents, c.is_essential,
                    COALESCE(SUM(t.amount_cents), 0) as spent
             FROM categories c
             LEFT JOIN transactions t ON t.category_id = c.id
                AND t.tx_type = 'expense' AND t.status = 'paid' AND substr(t.date, 1, 7) = ?1
             WHERE c.kind = 'expense'
             GROUP BY c.id
             ORDER BY c.budget_limit_cents DESC, spent DESC, c.name ASC",
        )
        .map_err(|e| e.to_string())?;

    let mut categories = Vec::new();
    let mut total_budget_cents = 0i64;
    let mut total_spent_cents = 0i64;

    let rows = cat_stmt
        .query_map(params![&month_prefix], |r| {
            let spent: i64 = r.get(5)?;
            let limit: i64 = r.get(3)?;
            let pct = if limit > 0 {
                (spent as f64 / limit as f64) * 100.0
            } else {
                0.0
            };
            Ok(CategorySpend {
                category_id: r.get(0)?,
                name: r.get(1)?,
                color: r.get(2)?,
                spent_cents: spent,
                budget_limit_cents: limit,
                share_pct: pct,
                is_essential: r.get::<_, i64>(4)? != 0,
            })
        })
        .map_err(|e| e.to_string())?;

    for r in rows {
        let cs = r.map_err(|e| e.to_string())?;
        total_budget_cents += cs.budget_limit_cents;
        total_spent_cents += cs.spent_cents;
        categories.push(cs);
    }

    let mut g_stmt = conn
        .prepare("SELECT id, name, target_cents, current_cents, deadline, color FROM goals ORDER BY created_at ASC")
        .map_err(|e| e.to_string())?;
    let goals = g_stmt
        .query_map([], |r| {
            Ok(Goal {
                id: r.get(0)?,
                name: r.get(1)?,
                target_cents: r.get(2)?,
                current_cents: r.get(3)?,
                deadline: r.get(4)?,
                color: r.get(5)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    let mut rec_stmt = conn
        .prepare(
            "SELECT t.id, t.description, t.amount_cents, t.tx_type,
                    CAST(substr(t.date, 9, 2) AS INTEGER),
                    COALESCE(c.name, 'Geral'),
                    COALESCE(crd.nickname, a.name, 'Conta Principal'),
                    t.service_icon
             FROM transactions t
             LEFT JOIN categories c ON t.category_id = c.id
             LEFT JOIN cards crd ON t.card_id = crd.id
             LEFT JOIN accounts a ON t.account_id = a.id
             WHERE t.is_recurring = 1 AND t.tx_type = 'expense'
             GROUP BY t.description
             ORDER BY t.amount_cents DESC",
        )
        .map_err(|e| e.to_string())?;

    let recurring_items = rec_stmt
        .query_map([], |r| {
            Ok(RecurringItem {
                id: r.get(0)?,
                description: r.get(1)?,
                amount_cents: r.get(2)?,
                tx_type: r.get(3)?,
                day_of_month: r.get(4)?,
                category_name: r.get(5)?,
                account_or_card: r.get(6)?,
                service_icon: r.get(7)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    let recurring_monthly_cents: i64 = recurring_items.iter().map(|i| i.amount_cents).sum();

    Ok(BudgetsAndGoalsView {
        total_budget_cents,
        total_spent_cents,
        remaining_cents: total_budget_cents - total_spent_cents,
        recurring_monthly_cents,
        recurring_annual_cents: recurring_monthly_cents * 12,
        categories,
        goals,
        recurring_items,
    })
}

#[tauri::command]
pub fn create_goal(
    state: State<AppState>,
    name: String,
    target_cents: i64,
    current_cents: i64,
    deadline: Option<String>,
    color: Option<String>,
) -> Result<Goal, String> {
    let trimmed = name.trim();
    if trimmed.is_empty() || target_cents <= 0 {
        return Err("Informe nome e valor objetivo válidos.".to_string());
    }
    let id = Uuid::new_v4().to_string();
    let now = Local::now().format("%Y-%m-%d %H:%M:%S").to_string();
    let col = color.unwrap_or_else(|| "#10B981".to_string());
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    conn.execute(
        "INSERT INTO goals (id, name, target_cents, current_cents, deadline, color, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![&id, trimmed, target_cents, current_cents.max(0), &deadline, &col, &now],
    )
    .map_err(|e| e.to_string())?;
    Ok(Goal {
        id,
        name: trimmed.to_string(),
        target_cents,
        current_cents: current_cents.max(0),
        deadline,
        color: col,
    })
}

#[tauri::command]
pub fn contribute_goal(state: State<AppState>, id: String, delta_cents: i64) -> Result<i64, String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    conn.execute(
        "UPDATE goals SET current_cents = MAX(0, current_cents + ?1) WHERE id = ?2",
        params![delta_cents, &id],
    )
    .map_err(|e| e.to_string())?;
    let updated: i64 = conn
        .query_row("SELECT current_cents FROM goals WHERE id = ?1", params![&id], |r| r.get(0))
        .unwrap_or(0);
    Ok(updated)
}

#[tauri::command]
pub fn delete_goal(state: State<AppState>, id: String) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    conn.execute("DELETE FROM goals WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

// =========================================================================
// REPORTS (Real-time paid transactions)
// =========================================================================

#[tauri::command]
pub fn get_reports_summary(
    state: State<AppState>,
    year: i32,
    month: u32,
) -> Result<ReportsSummary, String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let month_prefix = format!("{year:04}-{month:02}");

    let init_sum: i64 = conn
        .query_row("SELECT COALESCE(SUM(initial_balance_cents), 0) FROM accounts", [], |r| r.get(0))
        .unwrap_or(0);

    let (start_y, start_m) = shift_year_month(year, month, -5);
    let start_first_day = format!("{start_y:04}-{start_m:02}-01");
    let prior_inc: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE tx_type = 'income' AND status = 'paid' AND date < ?1",
            params![&start_first_day],
            |r| r.get(0),
        )
        .unwrap_or(0);
    let prior_exp: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE tx_type = 'expense' AND status = 'paid' AND date < ?1",
            params![&start_first_day],
            |r| r.get(0),
        )
        .unwrap_or(0);

    let mut running = init_sum + prior_inc - prior_exp;
    let start_balance_cents = running;
    let mut net_worth_history = Vec::with_capacity(6);

    for offset in (0..6).rev() {
        let (y, m) = shift_year_month(year, month, -(offset as i32));
        let pref = format!("{y:04}-{m:02}");
        let inc: i64 = conn
            .query_row(
                "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE tx_type = 'income' AND status = 'paid' AND substr(date, 1, 7) = ?1",
                params![&pref],
                |r| r.get(0),
            )
            .unwrap_or(0);
        let exp: i64 = conn
            .query_row(
                "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE tx_type = 'expense' AND status = 'paid' AND substr(date, 1, 7) = ?1",
                params![&pref],
                |r| r.get(0),
            )
            .unwrap_or(0);
        let opening = running;
        running += inc - exp;
        net_worth_history.push(NetWorthPoint {
            year: y,
            month: m,
            label: format!("{} {}", month_short_pt(m), y % 100),
            opening_cents: opening,
            ending_cents: running,
            income_cents: inc,
            expense_cents: exp,
        });
    }

    let current_balance_cents = running;
    let total_growth_cents = current_balance_cents - start_balance_cents;
    let total_growth_pct = if start_balance_cents.abs() > 0 {
        (total_growth_cents as f64 / start_balance_cents.abs() as f64) * 100.0
    } else if total_growth_cents > 0 {
        100.0
    } else {
        0.0
    };

    let month_inc: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_cents), 0) FROM transactions WHERE tx_type = 'income' AND status = 'paid' AND substr(date, 1, 7) = ?1",
            params![&month_prefix],
            |r| r.get(0),
        )
        .unwrap_or(0);

    let needs_cents: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(t.amount_cents), 0)
             FROM transactions t
             LEFT JOIN categories c ON t.category_id = c.id
             WHERE t.tx_type = 'expense' AND t.status = 'paid' AND substr(t.date, 1, 7) = ?1 AND COALESCE(c.is_essential, 1) = 1",
            params![&month_prefix],
            |r| r.get(0),
        )
        .unwrap_or(0);

    let wants_cents: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(t.amount_cents), 0)
             FROM transactions t
             LEFT JOIN categories c ON t.category_id = c.id
             WHERE t.tx_type = 'expense' AND t.status = 'paid' AND substr(t.date, 1, 7) = ?1 AND COALESCE(c.is_essential, 1) = 0",
            params![&month_prefix],
            |r| r.get(0),
        )
        .unwrap_or(0);

    let savings_cents = (month_inc - needs_cents - wants_cents).max(0);
    let denom = month_inc.max(needs_cents + wants_cents).max(1) as f64;

    let mut src_stmt = conn
        .prepare(
            "SELECT COALESCE(c.name, 'Outros'), COALESCE(c.color, '#10B981'), COALESCE(SUM(t.amount_cents), 0)
             FROM transactions t
             LEFT JOIN categories c ON t.category_id = c.id
             WHERE t.tx_type = 'income' AND t.status = 'paid' AND substr(t.date, 1, 7) = ?1
             GROUP BY t.category_id
             ORDER BY SUM(t.amount_cents) DESC",
        )
        .map_err(|e| e.to_string())?;
    let income_sources = src_stmt
        .query_map(params![&month_prefix], |r| {
            let amt: i64 = r.get(2)?;
            let share = if month_inc > 0 {
                (amt as f64 / month_inc as f64) * 100.0
            } else {
                0.0
            };
            Ok(IncomeSource {
                name: r.get(0)?,
                color: r.get(1)?,
                amount_cents: amt,
                share_pct: share,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    Ok(ReportsSummary {
        first_month_label: format!("{} {}", month_short_pt(start_m), start_y),
        current_month_label: format!("{} {}", month_short_pt(month), year),
        start_balance_cents,
        current_balance_cents,
        total_growth_cents,
        total_growth_pct,
        net_worth_history,
        needs_cents,
        wants_cents,
        savings_cents,
        needs_pct: (needs_cents as f64 / denom) * 100.0,
        wants_pct: (wants_cents as f64 / denom) * 100.0,
        savings_pct: (savings_cents as f64 / denom) * 100.0,
        income_sources,
    })
}

// =========================================================================
// EXPORT / IMPORT (CSV & JSON)
// =========================================================================

#[tauri::command]
pub fn export_transactions_csv(
    state: State<AppState>,
    year: Option<i32>,
    month: Option<u32>,
) -> Result<String, String> {
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let where_clause = match (year, month) {
        (Some(y), Some(m)) => format!("WHERE substr(t.date, 1, 7) = '{y:04}-{m:02}'"),
        _ => String::new(),
    };
    let txs = query_transactions(&conn, &where_clause, None)?;
    let mut csv = String::from("Data;Tipo;Descrição;Categoria;Conta/Cartão;Status;Nota;Valor (R$)\n");
    for t in txs {
        let val = format!("{:.2}", (t.amount_cents as f64) / 100.0).replace('.', ",");
        let tipo = match t.tx_type.as_str() {
            "income" => "Receita",
            "expense" => "Despesa",
            _ => "Transferência",
        };
        let st = if t.status == "paid" { "Pago" } else { "Pendente" };
        let desc = t.description.replace(';', ",");
        let note = t.notes.unwrap_or_default().replace([';', '\n', '\r'], " ");
        csv.push_str(&format!(
            "{};{};{};{};{};{};{};{}\n",
            t.date, tipo, desc, t.category_name, t.account_name, st, note, val
        ));
    }
    Ok(csv)
}

#[tauri::command]
pub fn export_profile_json(state: State<AppState>) -> Result<String, String> {
    let reg = state.registry.lock().map_err(|_| "Lock error".to_string())?;
    let active_name = reg
        .profiles
        .iter()
        .find(|p| p.id == reg.active_profile_id)
        .map(|p| p.name.clone())
        .unwrap_or_else(|| "Perfil".to_string());
    drop(reg);

    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;
    let txs = query_transactions(&conn, "", None)?;

    let mut acc_stmt = conn
        .prepare("SELECT id, name, account_type, initial_balance_cents, color, created_at FROM accounts")
        .map_err(|e| e.to_string())?;
    let accounts: Vec<serde_json::Value> = acc_stmt
        .query_map([], |r| {
            Ok(json!({
                "id": r.get::<_, String>(0)?,
                "name": r.get::<_, String>(1)?,
                "account_type": r.get::<_, String>(2)?,
                "initial_balance_cents": r.get::<_, i64>(3)?,
                "color": r.get::<_, String>(4)?,
                "created_at": r.get::<_, String>(5)?
            }))
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    let mut card_stmt = conn
        .prepare("SELECT id, nickname, last4, limit_cents, closing_day, due_day, color FROM cards")
        .map_err(|e| e.to_string())?;
    let cards: Vec<serde_json::Value> = card_stmt
        .query_map([], |r| {
            Ok(json!({
                "id": r.get::<_, String>(0)?,
                "nickname": r.get::<_, String>(1)?,
                "last4": r.get::<_, Option<String>>(2)?,
                "limit_cents": r.get::<_, i64>(3)?,
                "closing_day": r.get::<_, i32>(4)?,
                "due_day": r.get::<_, i32>(5)?,
                "color": r.get::<_, String>(6)?
            }))
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    let payload = json!({
        "app": "FinWise",
        "version": "1.0.0",
        "exported_at": Local::now().to_rfc3339(),
        "profile": active_name,
        "accounts": accounts,
        "cards": cards,
        "transactions": txs
    });

    serde_json::to_string_pretty(&payload).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn import_profile_json(state: State<AppState>, json_str: String) -> Result<usize, String> {
    let parsed: serde_json::Value =
        serde_json::from_str(&json_str).map_err(|e| format!("JSON inválido: {e}"))?;
    let now = Local::now().format("%Y-%m-%d %H:%M:%S").to_string();
    let conn = state.conn.lock().map_err(|_| "Lock error".to_string())?;

    if let Some(accounts) = parsed.get("accounts").and_then(|v| v.as_array()) {
        for a in accounts {
            let id = a.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let name = a.get("name").and_then(|v| v.as_str()).unwrap_or("Conta");
            let account_type = a.get("account_type").and_then(|v| v.as_str()).unwrap_or("checking");
            let init_bal = a.get("initial_balance_cents").and_then(|v| v.as_i64()).unwrap_or(0);
            let color = a.get("color").and_then(|v| v.as_str()).unwrap_or("#10B981");
            if !id.is_empty() {
                let _ = conn.execute(
                    "INSERT OR REPLACE INTO accounts (id, name, account_type, initial_balance_cents, color, created_at)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                    params![id, name, account_type, init_bal, color, &now],
                );
            }
        }
    }

    if let Some(cards) = parsed.get("cards").and_then(|v| v.as_array()) {
        for c in cards {
            let id = c.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let nickname = c.get("nickname").and_then(|v| v.as_str()).unwrap_or("Cartão");
            let last4 = c.get("last4").and_then(|v| v.as_str()).map(|s| {
                let d: String = s.chars().filter(|ch| ch.is_ascii_digit()).collect();
                d[d.len().saturating_sub(4)..].to_string()
            });
            let limit_cents = c.get("limit_cents").and_then(|v| v.as_i64()).unwrap_or(0);
            let closing_day = c.get("closing_day").and_then(|v| v.as_i64()).unwrap_or(5) as i32;
            let due_day = c.get("due_day").and_then(|v| v.as_i64()).unwrap_or(15) as i32;
            let color = c.get("color").and_then(|v| v.as_str()).unwrap_or("#7C3AED");
            if !id.is_empty() {
                let _ = conn.execute(
                    "INSERT OR REPLACE INTO cards (id, nickname, last4, limit_cents, closing_day, due_day, color, created_at)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
                    params![id, nickname, last4, limit_cents, closing_day, due_day, color, &now],
                );
            }
        }
    }

    let mut imported_txs = 0usize;
    if let Some(txs) = parsed.get("transactions").and_then(|v| v.as_array()) {
        for t in txs {
            let id = t.get("id").and_then(|v| v.as_str()).unwrap_or("");
            let tx_type = t.get("tx_type").and_then(|v| v.as_str()).unwrap_or("expense");
            let amount_cents = t.get("amount_cents").and_then(|v| v.as_i64()).unwrap_or(0);
            let desc = t.get("description").and_then(|v| v.as_str()).unwrap_or("Lançamento");
            let date = t.get("date").and_then(|v| v.as_str()).unwrap_or("2026-01-01");
            let category_id = t.get("category_id").and_then(|v| v.as_str());
            let account_id = t.get("account_id").and_then(|v| v.as_str());
            let target_account_id = t.get("target_account_id").and_then(|v| v.as_str());
            let card_id = t.get("card_id").and_then(|v| v.as_str());
            let status = t.get("status").and_then(|v| v.as_str()).unwrap_or("paid");
            let inst_group = t.get("installment_group_id").and_then(|v| v.as_str());
            let inst_num = t.get("installment_number").and_then(|v| v.as_i64()).map(|n| n as i32);
            let inst_tot = t.get("installment_total").and_then(|v| v.as_i64()).map(|n| n as i32);
            let is_rec = if t.get("is_recurring").and_then(|v| v.as_bool()).unwrap_or(false) { 1 } else { 0 };
            let notes = t.get("notes").and_then(|v| v.as_str());
            let service_icon = t.get("service_icon").and_then(|v| v.as_str());
            let payment_method = t.get("payment_method").and_then(|v| v.as_str());
            if !id.is_empty() && amount_cents > 0 {
                if conn
                    .execute(
                        "INSERT OR REPLACE INTO transactions (
                            id, tx_type, amount_cents, description, date, category_id, account_id,
                            target_account_id, card_id, status, installment_group_id, installment_number,
                            installment_total, is_recurring, notes, service_icon, payment_method, created_at
                         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18)",
                        params![
                            id, tx_type, amount_cents, desc, date, category_id, account_id,
                            target_account_id, card_id, status, inst_group, inst_num, inst_tot,
                            is_rec, notes, service_icon, payment_method, &now
                        ],
                    )
                    .is_ok()
                {
                    imported_txs += 1;
                }
            }
        }
    }

    Ok(imported_txs)
}
