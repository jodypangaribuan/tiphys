//! Historical command record bound to host, working directory, exit code, and duration.

use serde::{Deserialize, Serialize};

/// Rich history entry stored inside the encrypted local vault.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CommandRecord {
    /// Host alias where the command executed.
    pub host_alias: String,
    /// Remote working directory at invocation time.
    pub cwd: String,
    /// Raw command string (secrets redacted before indexing/search).
    pub command: String,
    /// Process exit code (`0` indicates success).
    pub exit_code: i32,
    /// Execution duration in milliseconds.
    pub duration_ms: u64,
    /// Unix epoch timestamp in seconds.
    pub executed_at: u64,
}

/// Extract unique `{{param}}` placeholder names from a runbook template.
#[must_use]
pub fn extract_runbook_params(template: &str) -> Vec<String> {
    let mut params = Vec::new();
    let mut rest = template;

    while let Some(start) = rest.find("{{") {
        let after_open = &rest[start + 2..];
        let Some(end) = after_open.find("}}") else {
            break;
        };
        let name = after_open[..end].trim();
        if !name.is_empty() && !params.iter().any(|existing| existing == name) {
            params.push(name.to_owned());
        }
        rest = &after_open[end + 2..];
    }

    params
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn extract_runbook_params_should_return_unique_placeholders() {
        let tpl = "systemctl restart {{service}} && systemctl status {{service}} -n {{lines}}";
        assert_eq!(extract_runbook_params(tpl), vec!["service", "lines"]);
    }
}
