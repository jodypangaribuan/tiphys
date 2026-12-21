//! Error types for `tiphys-ssh`.

use thiserror::Error;

/// Result alias using [`SshError`].
pub type Result<T> = std::result::Result<T, SshError>;

/// Errors produced by SSH, SFTP, or tunnel operations.
#[derive(Debug, Error)]
pub enum SshError {
    /// Transport layer is not wired yet for this build milestone.
    #[error("ssh transport backend is not implemented yet: {0}")]
    NotImplemented(&'static str),

    /// Connection failed for a target host alias.
    #[error("connection failed for host '{host}': {reason}")]
    Connection {
        /// Target host alias.
        host: String,
        /// Human-readable reason.
        reason: String,
    },

    /// Authentication was rejected or violated per-host key isolation.
    #[error("authentication failed for host '{host}': {reason}")]
    Auth {
        /// Target host alias.
        host: String,
        /// Human-readable reason.
        reason: String,
    },
}
