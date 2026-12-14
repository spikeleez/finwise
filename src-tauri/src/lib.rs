mod commands;
mod db;
mod models;

use db::AppState;
use tauri::Manager;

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
            let state = AppState::init(app_data_dir)
                .map_err(|e| format!("Falha ao inicializar FinWise: {e}"))?;
            app.manage(state);
            Ok(())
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
            commands::get_reports_summary,
            commands::export_transactions_csv,
            commands::export_profile_json,
            commands::import_profile_json,
        ])
        .run(tauri::generate_context!())
        .expect("Erro ao executar aplicativo FinWise");
}
