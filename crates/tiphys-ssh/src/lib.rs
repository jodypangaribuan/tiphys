//! Async SSH, SFTP, tunnel, topology, broadcast, scratchpad, and drift boundaries.
//!
//! Concrete transport implementations will wrap `russh` and `russh-sftp`
//! behind these types so core workflows stay testable offline.

pub mod broadcast;
pub mod drift;
pub mod error;
pub mod scratchpad;
pub mod session;
pub mod sftp;
pub mod topology;
pub mod tunnel;

pub use broadcast::{BroadcastStage, CanaryRollout, HostOutcome};
pub use drift::{DriftCategory, DriftComparison, DriftSnapshot};
pub use error::{Result, SshError};
pub use scratchpad::{ScratchpadTarget, ScratchpadTransfer};
pub use session::{CommandOutput, SessionId, SshSession};
pub use sftp::{RemoteEntry, SftpClient};
pub use topology::{HopNode, HopStatus, TopologyGraph, pinpoint_failed_hop};
pub use tunnel::{TunnelMode, TunnelPreset, TunnelSpec};
