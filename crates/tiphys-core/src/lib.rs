//! Core domain logic for tiphys.
//!
//! This crate has zero UI or Tauri dependencies so it can be reused by the
//! desktop app, CLI companion, TUI client, and scoped MCP server.

pub mod error;
pub mod firewall;
pub mod host;
pub mod redaction;
pub mod ssh_config;

pub use error::{CoreError, Result};
pub use firewall::{CommandFirewall, CommandRisk, Finding, FirewallVerdict};
pub use host::{Environment, HostProfile};
pub use redaction::{RedactionResult, SecretRedactor};
pub use ssh_config::{parse_ssh_config, parse_ssh_config_file};
