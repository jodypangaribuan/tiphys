//! Line-level diff generation powered by `similar`.

use serde::{Deserialize, Serialize};
use similar::{ChangeTag, TextDiff};

/// Operation type for a single diff line.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DiffTag {
    /// Unchanged context line.
    Equal,
    /// Line removed from the previous version.
    Delete,
    /// Line inserted in the new version.
    Insert,
}

/// Single line inside a [`LineDiff`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiffLine {
    /// Whether this line was kept, deleted, or inserted.
    pub tag: DiffTag,
    /// Line text without stripping trailing content.
    pub content: String,
    /// 1-based line number in the old buffer, if present.
    pub old_index: Option<usize>,
    /// 1-based line number in the new buffer, if present.
    pub new_index: Option<usize>,
}

/// Summary and full line listing comparing two config revisions.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LineDiff {
    /// Number of added lines.
    pub additions: usize,
    /// Number of removed lines.
    pub deletions: usize,
    /// Ordered diff lines.
    pub lines: Vec<DiffLine>,
}

/// Compute a line-by-line diff between `before` and `after`.
#[must_use]
pub fn compute_line_diff(before: &str, after: &str) -> LineDiff {
    let diff = TextDiff::from_lines(before, after);
    let mut additions = 0usize;
    let mut deletions = 0usize;
    let mut lines = Vec::new();

    for change in diff.iter_all_changes() {
        let tag = match change.tag() {
            ChangeTag::Equal => DiffTag::Equal,
            ChangeTag::Delete => {
                deletions += 1;
                DiffTag::Delete
            }
            ChangeTag::Insert => {
                additions += 1;
                DiffTag::Insert
            }
        };

        lines.push(DiffLine {
            tag,
            content: change.value().to_owned(),
            old_index: change.old_index().map(|idx| idx + 1),
            new_index: change.new_index().map(|idx| idx + 1),
        });
    }

    LineDiff {
        additions,
        deletions,
        lines,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn compute_line_diff_should_count_additions_and_deletions() {
        let result = compute_line_diff("listen 80;\nkeep;\n", "listen 443 ssl;\nkeep;\n");
        assert_eq!(result.additions, 1);
        assert_eq!(result.deletions, 1);
    }
}
