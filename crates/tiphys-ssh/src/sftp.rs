//! SFTP directory entry and client trait definitions.

use serde::{Deserialize, Serialize};

/// Metadata entry returned when listing a remote directory over SFTP.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RemoteEntry {
    /// File or directory name.
    pub name: String,
    /// Absolute remote path.
    pub path: String,
    /// Whether this entry is a directory.
    pub is_dir: bool,
    /// File size in bytes.
    pub size: u64,
    /// POSIX mode bits (for example `0o644`).
    pub mode: Option<u32>,
}

/// Interface for async remote file operations.
pub trait SftpClient: Send + Sync {
    /// Opt into transfer guarantees only after negotiating server support.
    fn transfer_capabilities(&self) -> tiphys_core::files::TransferCapabilities {
        tiphys_core::files::TransferCapabilities {
            resume: false,
            atomic_rename: false,
        }
    }

    /// List entries inside a remote directory path.
    fn list_dir(
        &self,
        remote_path: &str,
    ) -> impl std::future::Future<Output = crate::Result<Vec<RemoteEntry>>> + Send;
}
