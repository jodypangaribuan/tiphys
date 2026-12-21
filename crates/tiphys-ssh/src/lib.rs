//! Async SSH, SFTP, and tunnel transport boundaries for tiphys.
//!
//! Concrete transport implementations will wrap `russh` and `russh-sftp`
//! behind these traits so core workflows remain testable offline.

pub mod error;
pub mod session;
pub mod sftp;

pub use error::{Result, SshError};
pub use session::{CommandOutput, SessionId, SshSession, TunnelMode, TunnelSpec};
pub use sftp::{RemoteEntry, SftpClient};
