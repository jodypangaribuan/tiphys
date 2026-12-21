//! Shared application state managed by Tauri.

use tiphys_core::{CommandFirewall, SecretRedactor};

/// Immutable, thread-safe engines shared across Tauri command invocations.
pub struct AppState {
    /// Pastejacking shield and production command firewall.
    pub firewall: CommandFirewall,
    /// Real-time secret redaction rule engine.
    pub redactor: SecretRedactor,
}

impl AppState {
    /// Construct initial application state with default safety rules.
    pub fn initialize() -> tiphys_core::Result<Self> {
        Ok(Self {
            firewall: CommandFirewall::new(),
            redactor: SecretRedactor::default_rules()?,
        })
    }
}
