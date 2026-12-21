//! Local-first encrypted storage engine for `tiphys`.
//!
//! Built on SQLite + SQLCipher (`rusqlite`), FTS5 full-text search,
//! `rusqlite_migration`, OS keyring (`keyring`), and a single dedicated
//! database worker thread running in WAL mode.
//!
//! Repository traits defined here keep domain queries decoupled from SQLite so
//! a future PostgreSQL backend for team mode can plug in behind the same seam.

pub mod blob;
pub mod credentials;
pub mod error;
pub mod host_config;
mod inventory;
pub mod migrations;
pub mod repository;
pub mod worker;

pub use blob::{
    BlobFileStore, BlobKind, BlobRecord, DEFAULT_INLINE_THRESHOLD_BYTES, should_externalize_blob,
    validate_relative_blob_path, validate_sha256_hex,
};
pub use credentials::{CredentialStore, KeyringCredentialStore};
pub use error::{Result, StoreError};
pub use host_config::HostConfigRecord;
pub use migrations::{apply_migrations, vault_migrations};
pub use repository::{
    BlobMetadataRepository, CommandMemoryRepository, HostConfigRepository, HostRepository,
    InventoryRepository,
};
pub use worker::{DatabaseConfig, DatabaseWorker, VaultStats};
