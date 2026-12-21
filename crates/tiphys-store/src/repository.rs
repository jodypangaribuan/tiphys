//! Storage-agnostic repository traits.
//!
//! Local desktop builds implement these via SQLCipher + FTS5 ([`crate::DatabaseWorker`]).
//! Future team deployments can implement the same traits backed by PostgreSQL.

use crate::blob::{BlobKind, BlobRecord};
use crate::error::Result;
use crate::host_config::HostConfigRecord;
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

/// Persistence contract for rich multi-workspace host commissioning records.
pub trait HostConfigRepository: Send + Sync {
    /// Insert or update a host configuration and replace its normalized tag set atomically.
    fn upsert_host_config(
        &self,
        record: HostConfigRecord,
    ) -> impl std::future::Future<Output = Result<()>> + Send;

    /// List all host configurations for `workspace` ordered by alias.
    fn list_host_configs(
        &self,
        workspace: &str,
    ) -> impl std::future::Future<Output = Result<Vec<HostConfigRecord>>> + Send;

    /// Delete one host configuration (cascading its `host_tags` rows).
    fn delete_host_config(
        &self,
        workspace: &str,
        id: &str,
    ) -> impl std::future::Future<Output = Result<bool>> + Send;
}

/// Metadata index contract for external encrypted blob artifacts.
pub trait BlobMetadataRepository: Send + Sync {
    /// Insert or update metadata pointing at an external ciphertext blob file.
    fn upsert_blob_metadata(
        &self,
        record: BlobRecord,
    ) -> impl std::future::Future<Output = Result<()>> + Send;

    /// Fetch metadata for a single blob artifact by ID.
    fn get_blob_metadata(
        &self,
        id: &str,
    ) -> impl std::future::Future<Output = Result<Option<BlobRecord>>> + Send;

    /// List blob metadata entries in `workspace` filtered by artifact kind.
    fn list_blobs_by_kind(
        &self,
        workspace: &str,
        kind: BlobKind,
    ) -> impl std::future::Future<Output = Result<Vec<BlobRecord>>> + Send;

    /// Delete a blob metadata row and return its relative path if present.
    fn delete_blob_metadata(
        &self,
        id: &str,
    ) -> impl std::future::Future<Output = Result<Option<String>>> + Send;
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
