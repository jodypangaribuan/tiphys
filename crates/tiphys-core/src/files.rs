//! Transport-independent file queue contracts.

use crate::connection::TargetId;

/// One end of a file operation. The adapter interprets its own paths.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Location {
    /// A path on the device running the client.
    Local(std::path::PathBuf),
    /// A path on a specific workspace target.
    Remote(TargetId, String),
}

/// A local or cross-target copy. Temporary artifacts belong to the destination.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Transfer {
    /// Original file or directory.
    pub source: Location,
    /// Final path, published only after verification.
    pub destination: Location,
}

/// Destination-side capabilities reported by a transfer adapter.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct TransferCapabilities {
    /// Can seek and continue writing the staged object.
    pub resume: bool,
    /// Can publish a completed sibling in a single rename.
    pub atomic_rename: bool,
}

impl TransferCapabilities {
    /// A changed or unknown source requires a fresh transfer.
    #[must_use]
    pub fn can_resume(&self, saved_revision: &str, current_revision: Option<&str>) -> bool {
        self.resume && !saved_revision.is_empty() && current_revision == Some(saved_revision)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn can_resume_should_require_supported_and_unchanged_source() {
        let mut adapter = TransferCapabilities {
            resume: true,
            atomic_rename: true,
        };
        assert!(adapter.can_resume("a", Some("a")));
        assert!(!adapter.can_resume("a", Some("b")));
        assert!(!adapter.can_resume("a", None));
        adapter.resume = false;
        assert!(!adapter.can_resume("a", Some("a")));
    }
}
