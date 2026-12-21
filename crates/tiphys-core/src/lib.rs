//! Core domain logic for tiphys.
//!
//! This crate has zero UI or Tauri dependencies so it can be reused by the
//! desktop app, CLI companion, TUI client, and scoped MCP server.

pub mod access;
pub mod connection;
pub mod error;
pub mod files;
pub mod host;
pub mod incident;
pub mod lens;
pub mod memory;
pub mod monitoring;
pub mod radar;
pub mod safety;
pub mod sharing;
pub mod terminal;

pub use error::{CoreError, Result};
pub use host::{
    Environment, HostKeyChangeAssessment, HostProfile, KeyBinding, parse_ssh_config,
    parse_ssh_config_file,
};
pub use incident::{IncidentBundle, IncidentSection};
pub use lens::{LensKind, OutputLensMatch, detect_output_lens};
pub use memory::{CommandRecord, extract_runbook_params};
pub use radar::{RadarFinding, RadarKind, RadarSeverity};
pub use safety::{
    CommandFirewall, CommandRisk, DeadmanPlan, Finding, FirewallVerdict, RedactionResult,
    SecretRedactor, ValidatorSpec, validator_for_path,
};
pub use sharing::{SharePolicy, is_command_allowed_readonly};
