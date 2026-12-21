//! Ephemeral scratchpad and pipe-between-servers transfer models.

use serde::{Deserialize, Serialize};

/// Delivery mechanism for short-lived content pushed to a remote host.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum ScratchpadTarget {
    /// Stream directly into a remote command's standard input.
    StdinPipe {
        /// Command receiving stdin.
        command: String,
    },
    /// Write to a temporary path under `/tmp` deleted on session close.
    EphemeralTempFile {
        /// Generated path under `/tmp`.
        path: String,
    },
}

/// Metadata for a temporary local-to-remote or host-to-host payload.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScratchpadTransfer {
    /// Unique identifier used for cleanup tracking.
    pub id: String,
    /// Optional source host alias (`None` means local clipboard/file).
    pub source_host: Option<String>,
    /// Destination host alias.
    pub target_host: String,
    /// Delivery target.
    pub target: ScratchpadTarget,
    /// Automatically remove temporary artifacts when session closes.
    pub delete_on_close: bool,
}
