//! Local-first encrypted storage engine for `tiphys`.
//!
//! Built on SQLite + SQLCipher (`rusqlite`), FTS5 full-text search,
//! `rusqlite_migration`, OS keyring (`keyring`), and a single dedicated
//! database worker thread running in WAL mode.
//!
//! Repository traits defined here keep domain queries decoupled from SQLite so
//! a future PostgreSQL backend for team mode can plug in behind the same seam.

pub mod credentials;
pub mod error;
mod inventory;
pub mod migrations;
pub mod repository;
pub mod worker;

pub use credentials::{CredentialStore, KeyringCredentialStore};
pub use error::{Result, StoreError};
pub use migrations::{apply_migrations, vault_migrations};
pub use repository::{CommandMemoryRepository, HostRepository, InventoryRepository};
pub use worker::{DatabaseConfig, DatabaseWorker};
