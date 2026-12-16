mod commands;
mod db;
mod models;

use db::AppState;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::{Manager, PhysicalSize, Size, WindowEvent};

#[derive(Debug, Clone, Serialize, Deserialize)]
struct WindowState {
    width: u32,
    height: u32,
    maximized: bool,
}

fn window_state_path(app_data_dir: &std::path::Path) -> PathBuf {
    app_data_dir.join("FinWise").join("window-state.json")
}

fn load_window_state(path: &std::path::Path) -> Option<WindowState> {
    let raw = fs::read_to_string(path).ok()?;
    serde_json::from_str::<WindowState>(&raw).ok()
}

fn save_window_state(path: &std::path::Path, ws: &WindowState) {
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    if let Ok(json) = serde_json::to_string_pretty(ws) {
        let _ = fs::write(path, json);
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_process::init());

    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_updater::Builder::new().build());

    builder
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("Falha ao localizar pasta de dados: {e}"))?;
            let state = AppState::init(app_data_dir.clone())
                .map_err(|e| format!("Falha ao inicializar FinWise: {e}"))?;
            app.manage(state);

            // Restore last window size / maximized state; center on monitor if not maximized
            if let Some(win) = app.get_webview_window("main") {
                let ws_path = window_state_path(&app_data_dir);
                if let Some(ws) = load_window_state(&ws_path) {
                    let safe_w = ws.width.clamp(1080, 7680);
                    let safe_h = ws.height.clamp(700, 4320);
                    let _ = win.set_size(Size::Physical(PhysicalSize::new(safe_w, safe_h)));
                    if ws.maximized {
                        let _ = win.maximize();
                    } else {
                        let _ = win.center();
                    }
                } else {
                    let _ = win.center();
                }
            }

            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() != "main" {
                return;
            }
            match event {
                WindowEvent::Resized(_) | WindowEvent::CloseRequested { .. } => {
                    if window.is_minimized().unwrap_or(false) {
                        return;
                    }
                    if let Ok(app_data_dir) = window.app_handle().path().app_data_dir() {
                        let ws_path = window_state_path(&app_data_dir);
                        let is_max = window.is_maximized().unwrap_or(false);
                        let prev = load_window_state(&ws_path);
                        let (w, h) = if is_max {
                            // Keep previous unmaximized dimensions so unmaximizing restores cleanly
                            prev.map(|p| (p.width, p.height)).unwrap_or((1360, 880))
                        } else if let Ok(sz) = window.inner_size() {
                            (sz.width.max(1080), sz.height.max(700))
                        } else {
                            (1360, 880)
                        };
                        save_window_state(
                            &ws_path,
                            &WindowState {
                                width: w,
                                height: h,
                                maximized: is_max,
                            },
                        );
                    }
                }
                _ => {}
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_bootstrap,
            commands::complete_onboarding,
            commands::get_theme,
            commands::set_theme,
            commands::get_payment_preferences,
            commands::set_payment_preferences,
            commands::get_storage_info,
            commands::list_profiles,
            commands::create_profile,
            commands::update_profile,
            commands::verify_profile_password,
            commands::switch_profile,
            commands::delete_profile,
            commands::seed_demo_data,
            commands::list_accounts,
            commands::create_account,
            commands::delete_account,
            commands::list_categories,
            commands::create_category,
            commands::delete_category,
            commands::update_category_budget,
            commands::list_transactions,
            commands::create_transaction,
            commands::update_transaction,
            commands::toggle_transaction_status,
            commands::delete_transaction,
            commands::get_dashboard_summary,
            commands::create_card,
            commands::delete_card,
            commands::list_cards_with_invoices,
            commands::pay_card_invoice,
            commands::get_budgets_and_goals,
            commands::create_goal,
            commands::contribute_goal,
            commands::delete_goal,
            commands::list_goal_movements,
            commands::list_salaries,
            commands::create_salary,
            commands::toggle_salary_active,
            commands::delete_salary,
            commands::record_salary_for_month,
            commands::get_reports_summary,
            commands::export_transactions_csv,
            commands::export_profile_json,
            commands::import_profile_json,
        ])
        .run(tauri::generate_context!())
        .expect("Erro ao executar aplicativo FinWise");
}
