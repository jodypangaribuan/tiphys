//! One-click, time-boxed SSH tunnel preset definitions.

use serde::{Deserialize, Serialize};

/// Port forwarding direction for a tunnel preset.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum TunnelMode {
    /// Local port forwards to a remote destination (`-L`).
    Local,
    /// Remote port forwards back to a local destination (`-R`).
    Remote,
    /// Dynamic SOCKS5 proxy (`-D`).
    Dynamic,
}

/// Declarative definition for a single SSH tunnel.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TunnelSpec {
    /// Display name for the tunnel.
    pub name: String,
    /// Forwarding mode.
    pub mode: TunnelMode,
    /// Local bind port.
    pub local_port: u16,
    /// Remote destination host (unused for dynamic mode).
    pub remote_host: Option<String>,
    /// Remote destination port (unused for dynamic mode).
    pub remote_port: Option<u16>,
    /// Optional auto-expiry duration in seconds.
    pub ttl_seconds: Option<u64>,
}

/// Group of tunnels launched together for a project (for example DB + Redis + API).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TunnelPreset {
    /// Preset name shown in the cockpit.
    pub name: String,
    /// Host alias anchoring this preset.
    pub host_alias: String,
    /// Ordered tunnels included in this preset.
    pub tunnels: Vec<TunnelSpec>,
}
