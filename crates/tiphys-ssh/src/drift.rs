//! Cross-server drift diff data models (`staging` vs `prod`, `node-1` vs `node-2`).

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// Category compared when inspecting configuration drift between two servers.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum DriftCategory {
    /// Files under a config directory (for example `/etc/nginx`).
    ConfigFiles,
    /// Redacted environment variable keys/values.
    Environment,
    /// Listening TCP/UDP ports.
    OpenPorts,
    /// Installed runtime versions (Node, Rust, Python, Docker, etc.).
    RuntimeVersions,
    /// Active systemd/OpenRC services.
    ActiveServices,
}

/// Point-in-time snapshot collected from one host for drift comparison.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DriftSnapshot {
    /// Host alias.
    pub host_alias: String,
    /// Category represented by `entries`.
    pub category: DriftCategory,
    /// Normalized key-value observations (secrets redacted).
    pub entries: BTreeMap<String, String>,
}

/// Side-by-side comparison payload rendered in the Drift Diff view.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DriftComparison {
    /// Left-hand reference snapshot (for example `staging`).
    pub left: DriftSnapshot,
    /// Right-hand target snapshot (for example `prod`).
    pub right: DriftSnapshot,
}
