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

    /// A target cannot change its connection provider in place.
    #[error("target already belongs to a different provider")]
    ProviderMismatch,

    /// Inventory tags could not be serialized.
    #[error("invalid inventory tags")]
    InvalidTags(#[from] serde_json::Error),

    /// Host configuration violated a domain or persistence invariant.
    #[error("invalid host configuration: {0}")]
    InvalidHostConfig(&'static str),

    /// Blob relative path was empty, absolute, or attempted traversal.
    #[error("invalid blob relative path")]
    InvalidBlobPath,

    /// Blob root or target component was a symbolic link.
    #[error("blob path traverses or targets a symlink")]
    BlobSymlinkRejected,

    /// Blob SHA-256 digest was not 64 lowercase hexadecimal characters.
    #[error("invalid blob sha256 digest")]
    InvalidDigest,

    /// WAL truncation could not complete while another reader remained active.
    #[error("WAL checkpoint busy: could not truncate journal")]
    CheckpointBusy,

    /// External encrypted blob file I/O failed.
    #[error("blob store I/O error: {0}")]
    Io(#[from] std::io::Error),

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
