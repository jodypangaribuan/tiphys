//! Operational helper commands (validators, smart output lens, read-only policy).

use crate::error::CommandResult;
use tiphys_core::{
    OutputLensMatch, ValidatorSpec, detect_output_lens, is_command_allowed_readonly,
    validator_for_path,
};

/// Resolve the recommended syntax validator for a remote config file path.
#[tauri::command]
pub fn get_config_validator(remote_path: String) -> CommandResult<Option<ValidatorSpec>> {
    Ok(validator_for_path(&remote_path))
}

/// Detect whether command output qualifies for a Smart Output Lens view.
#[tauri::command]
pub fn detect_lens(
    command: String,
    sample_output: String,
) -> CommandResult<Option<OutputLensMatch>> {
    Ok(detect_output_lens(&command, &sample_output))
}

/// Check whether a command passes the conservative read-only share policy.
#[tauri::command]
pub fn check_readonly_command(command: String) -> CommandResult<bool> {
    Ok(is_command_allowed_readonly(&command))
}
