//! Live jump-host topology graph and fault-pinpoint helpers.

use serde::{Deserialize, Serialize};

/// Live reachability status for a single hop in a bastion chain.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum HopStatus {
    /// Hop responded within threshold.
    Healthy,
    /// Hop responds slowly or intermittently.
    Degraded,
    /// Hop failed to connect or timed out.
    Unreachable,
}

/// Node in a jump-host chain (`Laptop -> Bastion -> Jump2 -> Target`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HopNode {
    /// Host alias or endpoint label.
    pub label: String,
    /// Measured round-trip latency in milliseconds, if reachable.
    pub latency_ms: Option<u64>,
    /// Current status of this hop.
    pub status: HopStatus,
}

/// Ordered path from the local machine to the target host.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TopologyGraph {
    /// Target host alias being visualized.
    pub target_alias: String,
    /// Ordered hops from source to target.
    pub hops: Vec<HopNode>,
}

/// Return the first unreachable hop so users know exactly where a chain broke.
#[must_use]
pub fn pinpoint_failed_hop(graph: &TopologyGraph) -> Option<&HopNode> {
    graph
        .hops
        .iter()
        .find(|hop| hop.status == HopStatus::Unreachable)
}
