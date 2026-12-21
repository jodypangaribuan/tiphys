//! Threshold definitions and findings for passive zero-agent host checks.

use serde::{Deserialize, Serialize};

/// Category of passive health signal collected during normal SSH sessions.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum RadarKind {
    /// TLS certificate expiring soon.
    SslExpiry,
    /// Filesystem disk usage above warning threshold.
    DiskUsage,
    /// Inode exhaustion risk.
    InodeUsage,
    /// Pending system reboot flag (`/var/run/reboot-required`).
    RebootRequired,
}

/// Alert severity shown in the quiet radar inbox.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum RadarSeverity {
    /// Informational notice.
    Info,
    /// Needs attention soon.
    Warning,
    /// Outage risk imminent.
    Critical,
}

/// Single finding emitted by the passive radar scanner.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RadarFinding {
    /// Host alias where the signal was observed.
    pub host_alias: String,
    /// Check category.
    pub kind: RadarKind,
    /// Severity level.
    pub severity: RadarSeverity,
    /// Short actionable summary.
    pub summary: String,
}
