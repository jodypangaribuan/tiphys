//! Host and environment domain models.

use serde::{Deserialize, Serialize};
use std::path::PathBuf;

/// Deployment environment classification used for safety guardrails.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]
#[serde(rename_all = "lowercase")]
pub enum Environment {
    /// Production host with strict command firewall rules enabled by default.
    Prod,
    /// Staging or pre-production host.
    Staging,
    /// Local or development host.
    #[default]
    Dev,
}

impl Environment {
    /// Infer an environment tag from a host alias or hostname.
    #[must_use]
    pub fn infer(alias: &str, hostname: Option<&str>) -> Self {
        let lower_alias = alias.to_ascii_lowercase();
        let lower_host = hostname.unwrap_or_default().to_ascii_lowercase();

        for candidate in [lower_alias.as_str(), lower_host.as_str()] {
            if candidate.contains("prod") || candidate.contains("prd") {
                return Self::Prod;
            }
            if candidate.contains("stag") || candidate.contains("stg") || candidate.contains("uat")
            {
                return Self::Staging;
            }
        }

        Self::Dev
    }
}

/// Normalized host definition loaded from `~/.ssh/config` or the local vault.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HostProfile {
    /// Alias or human-friendly label (maps to SSH `Host`).
    pub alias: String,
    /// Target hostname or IP address (maps to SSH `HostName`).
    pub hostname: String,
    /// Optional login user (maps to SSH `User`).
    pub user: Option<String>,
    /// Target SSH port (defaults to `22`).
    pub port: u16,
    /// Explicit identity file mapped strictly to this host for key isolation.
    pub identity_file: Option<PathBuf>,
    /// Optional jump/bastion host chain (maps to SSH `ProxyJump`).
    pub proxy_jump: Option<String>,
    /// Environment tier used by guardrails and badges.
    pub environment: Environment,
    /// Source file or vault origin label.
    pub source: String,
}

impl HostProfile {
    /// Build a default host profile for a concrete SSH alias.
    #[must_use]
    pub fn new(alias: impl Into<String>, source: impl Into<String>) -> Self {
        let alias = alias.into();
        let environment = Environment::infer(&alias, None);
        Self {
            hostname: alias.clone(),
            alias,
            user: None,
            port: 22,
            identity_file: None,
            proxy_jump: None,
            environment,
            source: source.into(),
        }
    }

    /// Recompute the inferred environment from both alias and hostname.
    pub fn refresh_environment(&mut self) {
        self.environment = Environment::infer(&self.alias, Some(&self.hostname));
    }
}
