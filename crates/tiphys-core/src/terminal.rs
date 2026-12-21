//! Restoring a terminal layout does not imply that its remote jobs survived.

use crate::connection::TargetId;

/// Remote session manager capable of retaining a shell across disconnects.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Multiplexer {
    /// tmux session.
    Tmux,
    /// Zellij session.
    Zellij,
    /// GNU Screen session.
    Screen,
}

/// Reference to a detached shell. Never store commands, environment or keystrokes.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DetachedSession {
    /// Verified endpoint identity in the workspace.
    pub target: TargetId,
    /// Remote user who owns the session.
    pub account: String,
    /// Protocol for reattaching.
    pub manager: Multiplexer,
    /// Opaque session identifier reported by the remote manager.
    pub session_id: String,
}

/// Saved split tree for one tab.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Pane {
    /// A pane that needs a new shell on a specified target.
    Fresh(TargetId),
    /// A pane that may be reattached after verification.
    Detached(DetachedSession),
    /// Two panes shown side by side.
    Columns(Box<Pane>, Box<Pane>),
    /// Two panes stacked vertically.
    Rows(Box<Pane>, Box<Pane>),
}

impl DetachedSession {
    /// Offer reattachment only after a matching live observation on a verified route.
    #[must_use]
    pub fn can_reattach(&self, observed: Option<&Self>) -> bool {
        observed == Some(self)
            && !self.session_id.trim().is_empty()
            && !self.account.trim().is_empty()
            && !self.target.workspace.trim().is_empty()
            && !self.target.id.trim().is_empty()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn can_reattach_should_require_live_match_in_same_workspace() {
        let saved = DetachedSession {
            target: TargetId {
                workspace: "a".into(),
                id: "web".into(),
            },
            account: "ops".into(),
            manager: Multiplexer::Tmux,
            session_id: "42".into(),
        };
        let mut live = saved.clone();
        assert!(saved.can_reattach(Some(&live)));
        assert!(!saved.can_reattach(None));
        live.target.workspace = "b".into();
        assert!(!saved.can_reattach(Some(&live)));
    }
}
