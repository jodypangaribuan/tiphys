//! Syntax validator registry executed before applying or restarting configs.

use serde::{Deserialize, Serialize};

/// Describes how to validate a remote config file before restart.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ValidatorSpec {
    /// Short identifier (for example `nginx`, `sshd`, `sudoers`).
    pub kind: &'static str,
    /// Validation command executed safely against the staged file.
    pub command: &'static str,
    /// Human-readable description shown in the Config Time Machine UI.
    pub description: &'static str,
}

/// Select a matching config validator for a remote file path.
#[must_use]
pub fn validator_for_path(remote_path: &str) -> Option<ValidatorSpec> {
    let lower = remote_path.to_ascii_lowercase();

    if lower.contains("nginx") && lower.ends_with(".conf") {
        Some(ValidatorSpec {
            kind: "nginx",
            command: "nginx -t",
            description: "Validate nginx configuration syntax before reload.",
        })
    } else if lower.ends_with("sshd_config") || lower.contains("sshd_config.d/") {
        Some(ValidatorSpec {
            kind: "sshd",
            command: "sshd -t",
            description: "Validate OpenSSH daemon configuration to prevent lockout.",
        })
    } else if lower.contains("sudoers") {
        Some(ValidatorSpec {
            kind: "sudoers",
            command: "visudo -c",
            description: "Verify sudoers syntax before committing changes.",
        })
    } else if lower.ends_with("docker-compose.yml")
        || lower.ends_with("docker-compose.yaml")
        || lower.ends_with("compose.yml")
        || lower.ends_with("compose.yaml")
    {
        Some(ValidatorSpec {
            kind: "compose",
            command: "docker compose config --quiet",
            description: "Validate Docker Compose file schema.",
        })
    } else if lower.ends_with(".json") {
        Some(ValidatorSpec {
            kind: "json",
            command: "internal:json-parse",
            description: "Validate JSON syntax locally before upload.",
        })
    } else if lower.ends_with(".yaml") || lower.ends_with(".yml") {
        Some(ValidatorSpec {
            kind: "yaml",
            command: "internal:yaml-parse",
            description: "Validate YAML syntax locally before upload.",
        })
    } else {
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validator_for_path_should_resolve_known_config_types() {
        assert_eq!(
            validator_for_path("/etc/nginx/sites-enabled/app.conf").map(|v| v.kind),
            Some("nginx")
        );
        assert_eq!(
            validator_for_path("/etc/ssh/sshd_config").map(|v| v.kind),
            Some("sshd")
        );
        assert_eq!(
            validator_for_path("/srv/app/compose.yaml").map(|v| v.kind),
            Some("compose")
        );
        assert!(validator_for_path("/tmp/notes.txt").is_none());
    }
}
