//! Tauri 2 application library entrypoint for tiphys.

mod commands;
mod error;
mod state;

use state::AppState;

/// Configure and launch the tiphys Tauri application.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let _ = tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::from_default_env())
        .try_init();

    let app_state = match AppState::initialize() {
        Ok(state) => state,
        Err(err) => {
            eprintln!("failed to initialize tiphys state: {err}");
            std::process::exit(1);
        }
    };

    let result = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(app_state)
        .invoke_handler(tauri::generate_handler![
            commands::hosts::list_ssh_hosts,
            commands::hosts::list_connection_providers,
            commands::safety::check_command_safety,
            commands::safety::redact_secrets,
            commands::sync::diff_config_text,
            commands::ops::get_config_validator,
            commands::ops::detect_lens,
            commands::ops::check_readonly_command,
        ])
        .run(tauri::generate_context!());

    if let Err(err) = result {
        eprintln!("error while running tiphys: {err}");
        std::process::exit(1);
    }
}
