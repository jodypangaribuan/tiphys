//! Storage-agnostic repository traits.
//!
//! Local desktop builds implement these via SQLCipher + FTS5 ([`crate::DatabaseWorker`]).
//! Future team deployments can implement the same traits backed by PostgreSQL.

use crate::error::Result;
use tiphys_core::{CommandRecord, HostProfile, connection::InventoryEntry};

/// Workspace catalog, independent of the existing SSH profile repository.
pub trait InventoryRepository: Send + Sync {
    /// Save metadata without overwriting another workspace or changing a provider.
    fn upsert_entry(
        &self,
        entry: InventoryEntry,
    ) -> impl std::future::Future<Output = Result<()>> + Send;

    /// Search one workspace by literal alias, folder, provider or tag substring.
    fn search_inventory(
        &self,
        workspace: &str,
        query: &str,
    ) -> impl std::future::Future<Output = Result<Vec<InventoryEntry>>> + Send;
}

/// Persistence contract for managed SSH host profiles.
pub trait HostRepository: Send + Sync {
    /// Insert or update a host profile keyed by alias.
    fn upsert_host(
        &self,
        host: HostProfile,
    ) -> impl std::future::Future<Output = Result<()>> + Send;

    /// List all stored host profiles ordered by alias.
    fn list_hosts(&self) -> impl std::future::Future<Output = Result<Vec<HostProfile>>> + Send;
}

/// Persistence and full-text search contract for command memory entries.
pub trait CommandMemoryRepository: Send + Sync {
    /// Record an executed (secret-redacted) command entry.
    fn record_command(
        &self,
        record: CommandRecord,
    ) -> impl std::future::Future<Output = Result<i64>> + Send;

    /// Search command memory using full-text matching (FTS5 locally, `tsvector` in PostgreSQL).
    fn search_commands(
        &self,
        query: &str,
        limit: usize,
    ) -> impl std::future::Future<Output = Result<Vec<CommandRecord>>> + Send;
}
