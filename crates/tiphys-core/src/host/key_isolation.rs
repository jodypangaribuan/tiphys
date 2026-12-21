//! Per-host SSH key isolation and host-key change context models.

use serde::{Deserialize, Serialize};
use std::path::PathBuf;

/// Strict 1:1 mapping preventing SSH agent key enumeration across unrelated hosts.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct KeyBinding {
    /// Host alias owned by this binding.
    pub host_alias: String,
    /// Single identity file permitted when authenticating to this host.
    pub identity_file: PathBuf,
    /// Reject fallback to other keys stored in the OS SSH agent.
    pub identities_only: bool,
    /// Expected SHA-256 server host-key fingerprint recorded on first trust.
    pub expected_host_fingerprint: Option<String>,
}

/// Risk assessment shown when a remote server presents a changed host key.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum HostKeyChangeAssessment {
    /// Fingerprint matches previously trusted record.
    Trusted,
    /// First connection; requires TOFU confirmation.
    FirstSeen,
    /// Changed key with matching context (for example recent rebuild).
    LikelyRebuild,
    /// Unexpected mismatch on an established host; block by default.
    PotentialMitm,
}
