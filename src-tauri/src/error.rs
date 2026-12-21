//! Serializable IPC error types returned from Tauri commands.

use serde::Serialize;
use thiserror::Error;

/// Result alias for Tauri commands.
pub type CommandResult<T> = std::result::Result<T, AppError>;

/// Errors crossing the Tauri IPC boundary.
#[derive(Debug, Error, Serialize)]
#[serde(tag = "kind", content = "message", rename_all = "camelCase")]
pub enum AppError {
    /// Failed to resolve a system directory or SSH config path.
    #[error("path resolution failed: {0}")]
    Path(String),

    /// Core domain operation failed.
    #[error("core error: {0}")]
    Core(String),
}

impl From<tiphys_core::CoreError> for AppError {
    fn from(value: tiphys_core::CoreError) -> Self {
        Self::Core(value.to_string())
    }
}
