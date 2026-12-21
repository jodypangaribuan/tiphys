//! SSH session, command output, and tunnel preset definitions.

use serde::{Deserialize, Serialize};

/// Unique identifier for an active remote SSH session.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct SessionId(pub String);

/// Result of executing a single non-interactive command on a remote host.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CommandOutput {
    /// Exit status returned by the remote process.
    pub exit_code: i32,
    /// Captured standard output.
    pub stdout: String,
    /// Captured standard error.
    pub stderr: String,
    /// Execution duration in milliseconds.
    pub duration_ms: u64,
}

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

/// Declarative definition for a one-click, optionally time-boxed SSH tunnel.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TunnelSpec {
    /// Display name for the tunnel preset.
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

/// Interface for an established SSH session.
pub trait SshSession: Send + Sync {
    /// Return the session identifier.
    fn id(&self) -> &SessionId;

    /// Execute a command on the remote host without opening an interactive PTY.
    fn exec(
        &self,
        command: &str,
    ) -> impl std::future::Future<Output = crate::Result<CommandOutput>> + Send;
}
