//! Config Time Machine diffing and snapshot primitives for tiphys.
//!
//! Encrypted persistence (`chacha20poly1305` + `argon2`) and vendor-free Git
//! sync (`gix`) plug in behind this crate boundary.

pub mod diff;

pub use diff::{DiffLine, DiffTag, LineDiff, compute_line_diff};
