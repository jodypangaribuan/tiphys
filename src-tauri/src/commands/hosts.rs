//! Host discovery commands backed by OpenSSH config.

use crate::error::{AppError, CommandResult};
use tauri::{AppHandle, Manager};
use tiphys_core::{HostProfile, parse_ssh_config_file};

/// List hosts parsed from the user's `~/.ssh/config`.
///
/// Returns an empty list if `~/.ssh/config` does not exist yet.
#[tauri::command]
pub async fn list_ssh_hosts(app: AppHandle) -> CommandResult<Vec<HostProfile>> {
    let home = app
        .path()
        .home_dir()
        .map_err(|err| AppError::Path(err.to_string()))?;
    let config_path = home.join(".ssh").join("config");

    if !config_path.exists() {
        return Ok(Vec::new());
    }

    tokio::task::spawn_blocking(move || parse_ssh_config_file(&config_path))
        .await
        .map_err(|err| AppError::Core(err.to_string()))?
        .map_err(AppError::from)
}

/// List provider availability without reading local files or opening a connection.
#[tauri::command]
pub fn list_connection_providers() -> &'static [tiphys_core::connection::Provider] {
    tiphys_core::connection::PROVIDERS
}
