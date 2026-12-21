//! Guardrail commands for pastejacking shield, prod firewall, and redaction.

use crate::error::CommandResult;
use crate::state::AppState;
use tauri::State;
use tiphys_core::{Environment, FirewallVerdict, RedactionResult};

/// Inspect a command or clipboard buffer against safety guardrails.
#[tauri::command]
pub fn check_command_safety(
    command: String,
    environment: Environment,
    is_paste: bool,
    state: State<'_, AppState>,
) -> CommandResult<FirewallVerdict> {
    Ok(state.firewall.inspect(&command, environment, is_paste))
}

/// Mask detected secrets in text for share-screen mode or incident bundles.
#[tauri::command]
pub fn redact_secrets(text: String, state: State<'_, AppState>) -> CommandResult<RedactionResult> {
    Ok(state.redactor.redact(&text))
}
