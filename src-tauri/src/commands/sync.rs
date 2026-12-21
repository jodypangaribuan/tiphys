//! Config Time Machine diff commands.

use crate::error::CommandResult;
use tiphys_sync::{LineDiff, compute_line_diff};

/// Compute a line-by-line diff between two configuration text buffers.
#[tauri::command]
pub fn diff_config_text(before: String, after: String) -> CommandResult<LineDiff> {
    Ok(compute_line_diff(&before, &after))
}
