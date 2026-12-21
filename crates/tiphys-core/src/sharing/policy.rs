//! Time-boxed read-only policy and conservative command allowlist.

use serde::{Deserialize, Serialize};

/// Temporary access grant shared with a teammate without exposing SSH keys.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SharePolicy {
    /// Host alias scoped by this grant.
    pub host_alias: String,
    /// Expiration time as Unix epoch seconds.
    pub expires_at: u64,
    /// Restrict execution strictly to allowlisted read-only commands.
    pub read_only: bool,
    /// Optional single-use constraint.
    pub single_use: bool,
}

const READONLY_PREFIXES: &[&str] = &[
    "ls",
    "cat ",
    "head ",
    "tail ",
    "grep ",
    "rg ",
    "journalctl ",
    "systemctl status ",
    "df ",
    "du ",
    "free ",
    "uptime",
    "ps ",
    "ss ",
    "docker ps",
    "docker logs ",
];

const FORBIDDEN_METACHARS: &[char] = &[';', '&', '|', '>', '<', '`', '$', '\n', '\r'];

/// Conservative check for read-only temporary session commands.
#[must_use]
pub fn is_command_allowed_readonly(command: &str) -> bool {
    let trimmed = command.trim();
    if trimmed.is_empty() || trimmed.chars().any(|c| FORBIDDEN_METACHARS.contains(&c)) {
        return false;
    }

    READONLY_PREFIXES.iter().any(|prefix| {
        if prefix.ends_with(' ') {
            trimmed.starts_with(prefix)
        } else {
            trimmed == *prefix || trimmed.starts_with(&format!("{prefix} "))
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn is_command_allowed_readonly_should_reject_chaining_and_writes() {
        assert!(is_command_allowed_readonly("journalctl -u nginx -n 50"));
        assert!(!is_command_allowed_readonly("cat /etc/passwd; rm -rf /"));
        assert!(!is_command_allowed_readonly("systemctl restart nginx"));
        assert!(!is_command_allowed_readonly("tail -f app.log > /tmp/out"));
    }
}
