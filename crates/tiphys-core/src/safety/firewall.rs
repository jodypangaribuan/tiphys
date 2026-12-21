//! Pastejacking shield and production command firewall.

use crate::host::Environment;
use aho_corasick::{AhoCorasick, AhoCorasickBuilder};
use serde::{Deserialize, Serialize};

/// Severity assigned by [`CommandFirewall::inspect`].
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum CommandRisk {
    /// Safe to execute immediately.
    Safe,
    /// Worth confirming before running.
    Caution,
    /// High blast radius; require explicit confirmation.
    Critical,
}

/// Specific guardrail finding triggered by a command or pasted buffer.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Finding {
    /// Short identifier for UI display.
    pub rule: String,
    /// Human-readable explanation.
    pub message: String,
    /// Risk level contributed by this finding.
    pub risk: CommandRisk,
}

/// Evaluation result returned by [`CommandFirewall::inspect`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FirewallVerdict {
    /// Highest risk level found.
    pub risk: CommandRisk,
    /// Whether the client should block immediate execution and prompt the user.
    pub requires_confirmation: bool,
    /// Detailed list of triggered guardrail findings.
    pub findings: Vec<Finding>,
    /// Sanitized command text with dangerous control/ANSI sequences stripped.
    pub sanitized: String,
}

/// Inspects typed or pasted commands before they reach a remote shell.
#[derive(Debug, Clone)]
pub struct CommandFirewall {
    critical_matcher: Option<AhoCorasick>,
    caution_matcher: Option<AhoCorasick>,
}

const CRITICAL_NEEDLES: &[&str] = &[
    "rm -rf /",
    "rm -rf /*",
    "mkfs.",
    "dd if=",
    "drop database",
    "drop table",
    "truncate table",
    "docker system prune -a",
    "kubectl delete ns",
    "kubectl delete namespace",
];

const CAUTION_NEEDLES: &[&str] = &[
    "rm -rf",
    "reboot",
    "shutdown",
    "poweroff",
    "systemctl restart ssh",
    "systemctl stop ssh",
    "ufw disable",
    "iptables -f",
    "chmod -r 777",
    "curl ",
    "wget ",
];

impl Default for CommandFirewall {
    fn default() -> Self {
        Self::new()
    }
}

impl CommandFirewall {
    /// Construct a firewall with the default destructive-command rule sets.
    #[must_use]
    pub fn new() -> Self {
        let critical_matcher = AhoCorasickBuilder::new()
            .ascii_case_insensitive(true)
            .build(CRITICAL_NEEDLES)
            .ok();
        let caution_matcher = AhoCorasickBuilder::new()
            .ascii_case_insensitive(true)
            .build(CAUTION_NEEDLES)
            .ok();

        Self {
            critical_matcher,
            caution_matcher,
        }
    }

    /// Evaluate a command buffer against pastejacking and destructive-command rules.
    #[must_use]
    pub fn inspect(&self, command: &str, env: Environment, is_paste: bool) -> FirewallVerdict {
        let mut findings = Vec::new();
        let sanitized = strip_dangerous_control_chars(command);

        if sanitized != command {
            findings.push(Finding {
                rule: "hidden-control-chars".to_owned(),
                message: "Removed hidden control characters (possible pastejacking).".to_owned(),
                risk: CommandRisk::Caution,
            });
        }

        if is_paste && (sanitized.contains('\n') || sanitized.contains('\r')) {
            findings.push(Finding {
                rule: "multiline-paste".to_owned(),
                message: "Clipboard paste contains newline characters that could auto-execute."
                    .to_owned(),
                risk: CommandRisk::Caution,
            });
        }

        if let Some(matcher) = &self.critical_matcher
            && let Some(mat) = matcher.find(&sanitized)
            && let Some(needle) = CRITICAL_NEEDLES.get(mat.pattern().as_usize())
        {
            findings.push(Finding {
                rule: "destructive-command".to_owned(),
                message: format!("Matched high-impact pattern: '{needle}'."),
                risk: CommandRisk::Critical,
            });
        }

        if let Some(matcher) = &self.caution_matcher
            && let Some(mat) = matcher.find(&sanitized)
            && let Some(needle) = CAUTION_NEEDLES.get(mat.pattern().as_usize())
        {
            let lower = sanitized.to_ascii_lowercase();
            let is_pipe_shell = (needle.starts_with("curl ") || needle.starts_with("wget "))
                && (lower.contains("| sh") || lower.contains("| bash"));
            if is_pipe_shell {
                findings.push(Finding {
                    rule: "pipe-to-shell".to_owned(),
                    message: "Remote script piped directly into a shell.".to_owned(),
                    risk: CommandRisk::Critical,
                });
            } else if !needle.starts_with("curl ") && !needle.starts_with("wget ") {
                findings.push(Finding {
                    rule: "sensitive-command".to_owned(),
                    message: format!("Sensitive operation detected: '{needle}'."),
                    risk: CommandRisk::Caution,
                });
            }
        }

        let risk = findings
            .iter()
            .map(|f| f.risk)
            .max()
            .unwrap_or(CommandRisk::Safe);

        let requires_confirmation = match env {
            Environment::Prod => risk >= CommandRisk::Caution,
            Environment::Staging | Environment::Dev => risk == CommandRisk::Critical,
        };

        FirewallVerdict {
            risk,
            requires_confirmation,
            findings,
            sanitized,
        }
    }
}

fn strip_dangerous_control_chars(input: &str) -> String {
    input
        .chars()
        .filter(|ch| !ch.is_control() || matches!(ch, '\n' | '\r' | '\t'))
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn inspect_should_block_destructive_command_on_prod() {
        let fw = CommandFirewall::new();
        let verdict = fw.inspect("DROP TABLE users;", Environment::Prod, false);
        assert_eq!(verdict.risk, CommandRisk::Critical);
        assert!(verdict.requires_confirmation);
    }

    #[test]
    fn inspect_should_strip_escape_sequences_on_paste() {
        let fw = CommandFirewall::new();
        let verdict = fw.inspect("ls\x1b[201~\nwhoami", Environment::Dev, true);
        assert!(!verdict.sanitized.contains('\x1b'));
        assert!(
            verdict
                .findings
                .iter()
                .any(|f| f.rule == "hidden-control-chars")
        );
    }

    #[test]
    fn inspect_should_allow_safe_command() {
        let fw = CommandFirewall::new();
        let verdict = fw.inspect("systemctl status nginx", Environment::Prod, false);
        assert_eq!(verdict.risk, CommandRisk::Safe);
        assert!(!verdict.requires_confirmation);
    }
}
