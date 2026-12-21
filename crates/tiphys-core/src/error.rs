//! Error types for `tiphys-core`.

use std::path::PathBuf;
use thiserror::Error;

/// Result alias using [`CoreError`].
pub type Result<T> = std::result::Result<T, CoreError>;

/// Errors returned by core tiphys domain operations.
#[derive(Debug, Error)]
pub enum CoreError {
    /// Failed to read or inspect a local configuration file.
    #[error("failed to read {path}: {source}")]
    Io {
        /// Path that caused the I/O failure.
        path: PathBuf,
        /// Underlying OS error.
        #[source]
        source: std::io::Error,
    },

    /// A compiled regex pattern in the safety or redaction engine failed.
    #[error("invalid internal pattern '{pattern}': {source}")]
    Pattern {
        /// Pattern literal.
        pattern: String,
        /// Regex compiler error.
        #[source]
        source: regex::Error,
    },

    /// A configuration field could not be parsed cleanly.
    #[error("invalid config value for '{field}': {value}")]
    InvalidConfig {
        /// Config directive name.
        field: String,
        /// Raw value encountered.
        value: String,
    },
}
