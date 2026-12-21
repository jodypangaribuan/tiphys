//! Safety rails: pastejacking shield, prod command firewall, secret redaction,
//! anti-lockout dead-man's switch, and config syntax validators.

pub mod deadman;
pub mod firewall;
pub mod redaction;
pub mod validator;

pub use deadman::DeadmanPlan;
pub use firewall::{CommandFirewall, CommandRisk, Finding, FirewallVerdict};
pub use redaction::{RedactionResult, SecretRedactor};
pub use validator::{ValidatorSpec, validator_for_path};
