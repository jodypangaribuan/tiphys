//! Encrypted snapshot metadata and storage trait for Config Time Machine.

use serde::{Deserialize, Serialize};

/// Unique identifier for a stored configuration snapshot.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct SnapshotId(pub String);

/// Metadata describing a single saved revision of a remote config file.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConfigSnapshot {
    /// Unique snapshot ID.
    pub id: SnapshotId,
    /// Host alias where the file lives.
    pub host_alias: String,
    /// Absolute remote file path.
    pub remote_path: String,
    /// Unix epoch timestamp in seconds when captured.
    pub captured_at: u64,
    /// Optional validator kind run before save (for example `nginx`, `sshd`).
    pub validator_kind: Option<String>,
    /// Whether syntax validation passed.
    pub validation_passed: Option<bool>,
}

/// Abstract encrypted snapshot store (SQLCipher + ChaCha20-Poly1305 planned).
pub trait SnapshotStore: Send + Sync {
    /// List snapshots captured for a specific host and remote path.
    fn list(
        &self,
        host_alias: &str,
        remote_path: &str,
    ) -> std::result::Result<Vec<ConfigSnapshot>, String>;
}
