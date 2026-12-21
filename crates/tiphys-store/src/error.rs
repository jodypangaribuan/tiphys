//! Error types for `tiphys-store`.

use thiserror::Error;

/// Result alias using [`StoreError`].
pub type Result<T> = std::result::Result<T, StoreError>;

/// Errors returned by encrypted storage, migration, worker, or keyring operations.
#[derive(Debug, Error)]
pub enum StoreError {
    /// Underlying SQLite/SQLCipher error.
    #[error("database error: {0}")]
    Sqlite(#[from] rusqlite::Error),

    /// Schema migration error.
    #[error("migration error: {0}")]
    Migration(#[from] rusqlite_migration::Error),

    /// OS keyring operation failed.
    #[error("keyring error: {0}")]
    Keyring(#[from] keyring::Error),

    /// Dedicated database worker channel closed unexpectedly.
    #[error("database worker unavailable")]
    WorkerClosed,

    /// Failed to spawn the dedicated database worker thread.
    #[error("failed to start database worker thread: {0}")]
    WorkerSpawn(#[source] std::io::Error),
}
