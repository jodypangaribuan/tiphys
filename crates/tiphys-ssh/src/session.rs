//! SSH session and command execution types.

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
