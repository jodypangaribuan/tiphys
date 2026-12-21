//! Narrow read scopes shared by automation entry points. The broker must
//! authenticate the caller and supply current grants from trusted state.

use crate::connection::TargetId;

/// A caller cannot reuse another interface's grant.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Client {
    /// CLI companion.
    Cli,
    /// REST API bridge.
    Api,
    /// Sandboxed extension.
    Plugin,
    /// User-selected assistant.
    Assistant,
    /// Model Context Protocol client.
    Mcp,
}

/// Operations on evidence already selected and redacted by the operator.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EvidenceKind {
    /// Selected diagnostic output.
    Output,
    /// Selected incident report.
    Incident,
}

/// Scope resolved by the broker, never deserialized from an external request.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct EvidenceScope {
    /// Authenticated principal or plugin instance.
    pub principal: String,
    /// Interface on which access was granted.
    pub client: Client,
    /// Target in the owning workspace.
    pub target: TargetId,
    /// Allowed type of evidence.
    pub kind: EvidenceKind,
    /// One selected artifact.
    pub artifact: String,
}

/// Revocation removes the grant from the broker's active set.
#[derive(Debug)]
pub struct EvidenceGrant {
    /// Exact consent given by the operator.
    pub scope: EvidenceScope,
    /// Exclusive expiry in Unix seconds.
    pub expires_at: u64,
}

/// Scope check only. This never authorizes reading credentials or running commands.
#[must_use]
pub fn allows_evidence(grant: Option<&EvidenceGrant>, request: &EvidenceScope, now: u64) -> bool {
    grant.is_some_and(|grant| {
        now < grant.expires_at
            && grant.scope == *request
            && !request.principal.trim().is_empty()
            && !request.artifact.trim().is_empty()
            && !request.target.id.trim().is_empty()
            && !request.target.workspace.trim().is_empty()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allows_evidence_should_require_live_grant_and_exact_scope() {
        let grant = EvidenceGrant {
            scope: EvidenceScope {
                principal: "agent".into(),
                client: Client::Mcp,
                target: TargetId {
                    workspace: "team".into(),
                    id: "app".into(),
                },
                kind: EvidenceKind::Output,
                artifact: "selection".into(),
            },
            expires_at: 100,
        };
        let scope = &grant.scope;
        assert!(allows_evidence(Some(&grant), scope, 99));
        assert!(!allows_evidence(None, scope, 99));
        assert!(!allows_evidence(Some(&grant), scope, 100));
        for other in [
            EvidenceScope {
                client: Client::Plugin,
                ..scope.clone()
            },
            EvidenceScope {
                principal: "other".into(),
                ..scope.clone()
            },
            EvidenceScope {
                artifact: "other".into(),
                ..scope.clone()
            },
            EvidenceScope {
                kind: EvidenceKind::Incident,
                ..scope.clone()
            },
            EvidenceScope {
                target: TargetId {
                    workspace: "personal".into(),
                    id: "app".into(),
                },
                ..scope.clone()
            },
        ] {
            assert!(!allows_evidence(Some(&grant), &other, 99));
        }
    }
}
