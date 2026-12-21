//! Connection inventory shared by the desktop client and CLI.
//!
//! A provider describes how to reach a target. Listing a provider never
//! implies that it is installed, trusted or authorized to open a session.

use serde::Serialize;

/// Stable inventory identity. Aliases can repeat across sources or workspaces.
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct TargetId {
    /// Owning workspace.
    pub workspace: String,
    /// Opaque identifier assigned by inventory, independent of display name.
    pub id: String,
}

/// Workspace-owned catalog metadata. Provider-specific configuration stays
/// separate so inventory operations never need access to credentials.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct InventoryEntry {
    /// Stable identity across moves and renames.
    pub target: TargetId,
    /// Provider identifier, retained even when its adapter is unavailable.
    pub provider: String,
    /// Human-readable alias.
    pub alias: String,
    /// Logical folder path relative to the workspace root.
    pub folder: String,
    /// Operator-defined tags.
    pub tags: Vec<String>,
}

/// Connection types grouped by the client surface they require.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum ProviderGroup {
    /// Interactive shells and devices.
    Terminal,
    /// File access and transfer.
    Files,
    /// Graphical sessions.
    Desktop,
    /// Infrastructure APIs and local runtimes.
    Integration,
}

/// What this build can actually do with a provider.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum ProviderStatus {
    /// Read local profiles without connecting.
    ImportOnly,
    /// Transport is not available.
    Planned,
}

/// Public metadata only. No connection settings or credentials.
#[derive(Debug, Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Provider {
    /// Stable provider identifier.
    pub id: &'static str,
    /// Display name.
    pub label: &'static str,
    /// Intended client surface.
    pub group: ProviderGroup,
    /// Availability in this build.
    pub status: ProviderStatus,
}

const fn planned(id: &'static str, label: &'static str, group: ProviderGroup) -> Provider {
    Provider {
        id,
        label,
        group,
        status: ProviderStatus::Planned,
    }
}

/// Built-in inventory. No live transport is registered yet.
pub const PROVIDERS: &[Provider] = &[
    Provider {
        id: "ssh",
        label: "SSH",
        group: ProviderGroup::Terminal,
        status: ProviderStatus::ImportOnly,
    },
    planned("mosh", "Mosh", ProviderGroup::Terminal),
    planned("serial", "Serial", ProviderGroup::Terminal),
    planned("telnet", "Telnet", ProviderGroup::Terminal),
    planned("sftp", "SFTP", ProviderGroup::Files),
    planned("scp", "SCP", ProviderGroup::Files),
    planned("ftp", "FTP", ProviderGroup::Files),
    planned("webdav", "WebDAV", ProviderGroup::Files),
    planned("smb", "SMB", ProviderGroup::Files),
    planned("rdp", "RDP", ProviderGroup::Desktop),
    planned("vnc", "VNC", ProviderGroup::Desktop),
    planned("docker", "Docker", ProviderGroup::Integration),
    planned("compose", "Compose stacks", ProviderGroup::Integration),
    planned("kubernetes", "Kubernetes pods", ProviderGroup::Integration),
    planned("proxmox", "Proxmox", ProviderGroup::Integration),
    planned("wsl", "WSL", ProviderGroup::Integration),
];

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashSet;

    #[test]
    fn providers_should_have_unique_ids_and_only_offer_ssh_import() {
        let mut seen = HashSet::new();
        for provider in PROVIDERS {
            assert!(seen.insert(provider.id));
            assert_eq!(
                provider.status == ProviderStatus::ImportOnly,
                provider.id == "ssh"
            );
        }
        assert!(seen.contains("ssh"));
        assert_eq!(
            serde_json::to_value(ProviderStatus::ImportOnly).unwrap(),
            "importOnly"
        );
    }
}
