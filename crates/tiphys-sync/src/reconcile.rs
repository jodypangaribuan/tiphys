//! Offline-first reconciliation of a single record across sync providers.

/// How to reconcile an authenticated revision of the same workspace record.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Decision {
    /// Local and remote revisions agree.
    Unchanged,
    /// Only the local revision changed.
    Publish,
    /// Only the remote revision changed.
    Fetch,
    /// Both sides changed independently. Keep both for review.
    Conflict,
}

/// Compare opaque revision identifiers against the last successful sync.
/// Deletions need explicit tombstone revisions. A failed read is never a deletion.
#[must_use]
pub fn reconcile(base: &str, local: &str, remote: &str) -> Decision {
    if local == remote {
        Decision::Unchanged
    } else if base == remote {
        Decision::Publish
    } else if base == local {
        Decision::Fetch
    } else {
        Decision::Conflict
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reconcile_should_preserve_concurrent_edits_and_deletions() {
        assert_eq!(reconcile("a", "b", "b"), Decision::Unchanged);
        assert_eq!(reconcile("a", "b", "a"), Decision::Publish);
        assert_eq!(reconcile("a", "a", "b"), Decision::Fetch);
        assert_eq!(reconcile("a", "b", "deleted"), Decision::Conflict);
    }
}
