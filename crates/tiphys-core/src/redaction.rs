//! Real-time secret redaction for share-screen mode and incident bundles.

use crate::error::{CoreError, Result};
use regex::Regex;
use serde::{Deserialize, Serialize};
use std::borrow::Cow;

const REDACTED_TOKEN: &str = "[REDACTED]";

/// Result of running [`SecretRedactor::redact`] over text.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RedactionResult {
    /// Sanitized text safe to render in share-screen mode or export bundles.
    pub output: String,
    /// Number of secret matches replaced.
    pub redaction_count: usize,
}

/// Regex-backed redactor that masks common API keys, tokens, JWTs, PEM blocks,
/// and sensitive `KEY=VALUE` assignments.
#[derive(Debug, Clone)]
pub struct SecretRedactor {
    rules: Vec<Regex>,
}

impl SecretRedactor {
    /// Build the default redactor rule set.
    pub fn default_rules() -> Result<Self> {
        let patterns = [
            // PEM private key blocks.
            r"(?s)-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----.*?-----END [A-Z0-9 ]*PRIVATE KEY-----",
            // JWTs (header.payload.signature).
            r"\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b",
            // Common cloud and developer token prefixes.
            r"\bAKIA[0-9A-Z]{16}\b",
            r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b",
            r"\bsk-[A-Za-z0-9_-]{20,}\b",
            // Key/value assignments for secrets and passwords.
            r"(?i)(?:password|passwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token)\s*[:=]\s*[^\s'\x22,;]+",
        ];

        let mut rules = Vec::with_capacity(patterns.len());
        for pattern in patterns {
            let compiled = Regex::new(pattern).map_err(|source| CoreError::Pattern {
                pattern: pattern.to_owned(),
                source,
            })?;
            rules.push(compiled);
        }

        Ok(Self { rules })
    }

    /// Replace detected secrets with `[REDACTED]`.
    #[must_use]
    pub fn redact(&self, input: &str) -> RedactionResult {
        let mut current = Cow::Borrowed(input);
        let mut redaction_count = 0usize;

        for rule in &self.rules {
            let matches = rule.find_iter(&current).count();
            if matches > 0 {
                redaction_count += matches;
                current = Cow::Owned(rule.replace_all(&current, REDACTED_TOKEN).into_owned());
            }
        }

        RedactionResult {
            output: current.into_owned(),
            redaction_count,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn redact_should_mask_tokens_and_assignments() {
        let redactor = SecretRedactor::default_rules().unwrap();
        let sample = "AWS_KEY=AKIAIOSFODNN7EXAMPLE\nDATABASE_PASSWORD=supersecret\nnormal=ok";
        let result = redactor.redact(sample);
        assert_eq!(result.redaction_count, 2);
        assert!(!result.output.contains("AKIAIOSFODNN7EXAMPLE"));
        assert!(!result.output.contains("supersecret"));
        assert!(result.output.contains("normal=ok"));
    }
}
