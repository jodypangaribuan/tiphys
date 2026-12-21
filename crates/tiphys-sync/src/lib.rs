//! Config Time Machine diffing and snapshot primitives for tiphys.
//!
//! Encrypted persistence (`chacha20poly1305` + `argon2`) and vendor-free Git
//! sync (`gix`) plug in behind this crate boundary.

pub mod diff;
pub mod reconcile;
pub mod snapshot;

pub use diff::{DiffLine, DiffTag, LineDiff, compute_line_diff};
pub use snapshot::{ConfigSnapshot, SnapshotId, SnapshotStore};
