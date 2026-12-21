//! Anti-lockout dead-man's switch definitions for high-risk system files.

use serde::{Deserialize, Serialize};

/// Planned rollback timer protecting critical connectivity configs.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeadmanPlan {
    /// Remote file path being edited (for example `/etc/ssh/sshd_config`).
    pub remote_path: String,
    /// Seconds before automatic rollback if no fresh SSH probe succeeds.
    pub rollback_after_seconds: u64,
    /// Snapshot identifier holding the last known-good contents.
    pub snapshot_id: String,
    /// Whether an independent SSH verification probe is required to disarm.
    pub require_fresh_ssh_probe: bool,
}

const PROTECTED_PATHS: &[&str] = &[
    "/etc/ssh/sshd_config",
    "/etc/ssh/sshd_config.d/",
    "/etc/ufw/",
    "/etc/iptables/",
    "/etc/netplan/",
    "/etc/nftables.conf",
];

/// Return `true` if editing `remote_path` should arm a dead-man's switch.
#[must_use]
pub fn is_lockout_sensitive_path(remote_path: &str) -> bool {
    PROTECTED_PATHS
        .iter()
        .any(|prefix| remote_path.starts_with(prefix))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn is_lockout_sensitive_path_should_match_ssh_and_firewall_configs() {
        assert!(is_lockout_sensitive_path("/etc/ssh/sshd_config"));
        assert!(is_lockout_sensitive_path("/etc/netplan/01-netcfg.yaml"));
        assert!(!is_lockout_sensitive_path("/var/www/html/index.html"));
    }
}
