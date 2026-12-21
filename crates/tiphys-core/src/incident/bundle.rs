//! Auto-redacted incident snapshot structures ready to share for post-mortems.

use crate::safety::SecretRedactor;
use serde::{Deserialize, Serialize};

/// Single diagnostic command output section inside an [`IncidentBundle`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IncidentSection {
    /// Human-readable title (for example `Memory Usage`).
    pub title: String,
    /// Read-only diagnostic command executed.
    pub command: String,
    /// Captured output after secret redaction.
    pub content: String,
}

/// Self-contained diagnostic bundle collected with one click during outages.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IncidentBundle {
    /// Target host alias.
    pub host_alias: String,
    /// Unix epoch timestamp in seconds when collected.
    pub captured_at: u64,
    /// Total number of secrets masked across all sections.
    pub redaction_count: usize,
    /// Collected diagnostic sections.
    pub sections: Vec<IncidentSection>,
}

impl IncidentBundle {
    /// Build a redacted bundle from raw `(title, command, output)` tuples.
    #[must_use]
    pub fn build_redacted(
        host_alias: impl Into<String>,
        captured_at: u64,
        raw_sections: Vec<(String, String, String)>,
        redactor: &SecretRedactor,
    ) -> Self {
        let mut total = 0usize;
        let mut sections = Vec::with_capacity(raw_sections.len());

        for (title, command, raw_output) in raw_sections {
            let redacted = redactor.redact(&raw_output);
            total += redacted.redaction_count;
            sections.push(IncidentSection {
                title,
                command,
                content: redacted.output,
            });
        }

        Self {
            host_alias: host_alias.into(),
            captured_at,
            redaction_count: total,
            sections,
        }
    }
}
