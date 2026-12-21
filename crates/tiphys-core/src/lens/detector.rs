//! Recognizes common structured terminal commands for interactive lens rendering.

use serde::{Deserialize, Serialize};

/// Interactive lens view type compatible with a command's output.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum LensKind {
    /// Container table (`docker ps`).
    DockerPs,
    /// Listening sockets table with quick-tunnel action (`ss -tulpn`).
    ListeningPorts,
    /// Service health card (`systemctl status`).
    SystemdStatus,
    /// Disk usage bars (`df -h`).
    DiskUsage,
    /// Process list (`ps aux`).
    ProcessList,
    /// Pretty filterable JSON log stream.
    JsonLines,
}

/// Match result suggesting an interactive lens button in the terminal bar.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OutputLensMatch {
    /// Recommended lens renderer.
    pub kind: LensKind,
    /// Short button label shown to the user.
    pub label: &'static str,
}

/// Detect whether a command and output snippet can be viewed through a Smart Output Lens.
#[must_use]
pub fn detect_output_lens(command: &str, sample_output: &str) -> Option<OutputLensMatch> {
    let cmd = command.trim().to_ascii_lowercase();

    if cmd.starts_with("docker ps") {
        Some(OutputLensMatch {
            kind: LensKind::DockerPs,
            label: "Containers table",
        })
    } else if cmd.starts_with("ss ") && cmd.contains("l") {
        Some(OutputLensMatch {
            kind: LensKind::ListeningPorts,
            label: "Ports & tunnels",
        })
    } else if cmd.starts_with("systemctl status") {
        Some(OutputLensMatch {
            kind: LensKind::SystemdStatus,
            label: "Service card",
        })
    } else if cmd.starts_with("df ") {
        Some(OutputLensMatch {
            kind: LensKind::DiskUsage,
            label: "Disk usage",
        })
    } else if cmd.starts_with("ps aux") || cmd.starts_with("ps -ef") {
        Some(OutputLensMatch {
            kind: LensKind::ProcessList,
            label: "Processes table",
        })
    } else if sample_output.trim_start().starts_with('{')
        && serde_json::from_str::<serde_json::Value>(sample_output.lines().next()?).is_ok()
    {
        Some(OutputLensMatch {
            kind: LensKind::JsonLines,
            label: "JSON inspector",
        })
    } else {
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detect_output_lens_should_match_ports_and_json() {
        assert_eq!(
            detect_output_lens("ss -tulpn", "").map(|m| m.kind),
            Some(LensKind::ListeningPorts)
        );
        assert_eq!(
            detect_output_lens("tail app.log", "{\"level\":\"info\"}\n").map(|m| m.kind),
            Some(LensKind::JsonLines)
        );
    }
}
