//! Canary broadcast rollout state (execute on one host before promoting).

use serde::{Deserialize, Serialize};

/// Stage in a staged multi-host command rollout.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum BroadcastStage {
    /// Waiting for canary execution.
    Draft,
    /// Running on the single designated canary host.
    CanaryRunning,
    /// Canary succeeded; waiting for explicit human promotion.
    AwaitingPromotion,
    /// Running on remaining hosts with auto-stop on failure.
    Promoting,
    /// Aborted because a host returned a non-zero exit code.
    Halted,
    /// Completed successfully across all targets.
    Completed,
}

/// Execution summary for a single host in a canary rollout.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HostOutcome {
    /// Host alias.
    pub host_alias: String,
    /// Process exit code.
    pub exit_code: i32,
    /// Captured output (redacted before comparison display if enabled).
    pub output_preview: String,
}

/// Tracks a staged multi-host broadcast command.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CanaryRollout {
    /// Command to execute.
    pub command: String,
    /// Single host run before promotion.
    pub canary_host: String,
    /// Remaining target host aliases.
    pub target_hosts: Vec<String>,
    /// Current lifecycle stage.
    pub stage: BroadcastStage,
    /// Recorded outcomes so far.
    pub outcomes: Vec<HostOutcome>,
}
