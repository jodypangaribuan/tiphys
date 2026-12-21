//! Metadata index and path-safe file storage for external encrypted blobs.
//!
//! Large artifacts (session recordings, blackbox incident bundles, and large
//! config snapshots) are stored outside SQLite as pre-encrypted ciphertext
//! files so the encrypted database stays small and WAL checkpoints stay fast.
//! SQLite retains only searchable metadata, relative path, byte size, and the
//! caller-provided SHA-256 hex digest.

use crate::error::{Result, StoreError};
use rusqlite::{Connection, OptionalExtension, params};
use std::fs::{self, File, OpenOptions};
use std::io::Write;
use std::path::{Component, Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};

static TEMP_FILE_SEQ: AtomicU64 = AtomicU64::new(0);
const MAX_TEMP_ATTEMPTS: u32 = 16;

/// Payloads larger than 64 KiB should be stored as external encrypted blobs.
pub const DEFAULT_INLINE_THRESHOLD_BYTES: usize = 64 * 1024;

/// Return `true` when a payload should be externalized instead of stored inline in SQLite.
#[must_use]
pub const fn should_externalize_blob(size_bytes: usize) -> bool {
    size_bytes > DEFAULT_INLINE_THRESHOLD_BYTES
}

/// Artifact category for an external encrypted blob.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BlobKind {
    /// Redacted terminal recording payload (T10).
    SessionRecording,
    /// Auto-redacted Blackbox incident snapshot bundle (#13).
    IncidentBundle,
    /// Large configuration file snapshot payload (#5).
    ConfigSnapshot,
}

impl BlobKind {
    /// Return the stable database string representation.
    #[must_use]
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::SessionRecording => "session_recording",
            Self::IncidentBundle => "incident_bundle",
            Self::ConfigSnapshot => "config_snapshot",
        }
    }

    fn from_db(raw: &str) -> Result<Self> {
        match raw {
            "session_recording" => Ok(Self::SessionRecording),
            "incident_bundle" => Ok(Self::IncidentBundle),
            "config_snapshot" => Ok(Self::ConfigSnapshot),
            _ => Err(StoreError::InvalidHostConfig("unknown blob kind")),
        }
    }
}

/// Metadata row stored in `blob_objects` pointing at an external ciphertext file.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BlobRecord {
    /// Stable unique identifier for the blob artifact.
    pub id: String,
    /// Workspace owning this artifact.
    pub workspace: String,
    /// Artifact category.
    pub kind: BlobKind,
    /// Optional host identifier associated with this artifact.
    pub host_id: Option<String>,
    /// Safe relative path beneath the configured blob store root directory.
    pub rel_path: String,
    /// Lowercase 64-character SHA-256 hex digest computed over the ciphertext.
    pub sha256_hex: String,
    /// Ciphertext byte length.
    pub size_bytes: u64,
    /// Creation timestamp in Unix seconds.
    pub created_at: u64,
}

/// Reject empty, absolute, backslash, NUL, or parent-traversal relative paths.
pub fn validate_relative_blob_path(rel_path: &str) -> Result<()> {
    if rel_path.is_empty()
        || rel_path.contains('\0')
        || rel_path.contains('\\')
        || rel_path.starts_with('/')
    {
        return Err(StoreError::InvalidBlobPath);
    }

    let path = Path::new(rel_path);
    let mut saw_normal = false;
    for component in path.components() {
        match component {
            Component::Normal(_) => saw_normal = true,
            Component::CurDir
            | Component::ParentDir
            | Component::RootDir
            | Component::Prefix(_) => return Err(StoreError::InvalidBlobPath),
        }
    }

    if !saw_normal {
        return Err(StoreError::InvalidBlobPath);
    }
    Ok(())
}

/// Validate a lowercase 64-character SHA-256 hexadecimal digest.
pub fn validate_sha256_hex(digest: &str) -> Result<()> {
    let valid = digest.len() == 64
        && digest
            .bytes()
            .all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte));
    if !valid {
        return Err(StoreError::InvalidDigest);
    }
    Ok(())
}

/// File-backed store for pre-encrypted ciphertext blobs confined to a single root directory.
///
/// Writes use a sibling temporary file, `sync_all`, and atomic rename so interrupted
/// writes never corrupt an existing artifact.
#[derive(Debug, Clone)]
pub struct BlobFileStore {
    root: PathBuf,
}

impl BlobFileStore {
    /// Create a blob file store rooted at `root`.
    #[must_use]
    pub fn new(root: impl Into<PathBuf>) -> Self {
        Self { root: root.into() }
    }

    /// Resolve a validated relative path strictly inside `root` without allowing symlinks.
    pub fn resolve_path(&self, rel_path: &str) -> Result<PathBuf> {
        validate_relative_blob_path(rel_path)?;
        self.verify_existing_chain(rel_path, false)?;
        Ok(self.root.join(rel_path))
    }

    // Check every existing ancestor and final component with symlink_metadata
    // so symlinks inside the blob directory cannot redirect reads, writes, or deletes.
    // Note: without platform-specific `openat(..., O_NOFOLLOW)` bindings, this
    // rejects pre-existing symlinks in pure safe Rust.
    fn verify_existing_chain(&self, rel_path: &str, create_parents: bool) -> Result<PathBuf> {
        if create_parents {
            fs::create_dir_all(&self.root)?;
        }
        let root_meta = match fs::symlink_metadata(&self.root) {
            Ok(meta) => meta,
            Err(err) if !create_parents && err.kind() == std::io::ErrorKind::NotFound => {
                return Ok(self.root.join(rel_path));
            }
            Err(err) => return Err(StoreError::Io(err)),
        };
        if root_meta.file_type().is_symlink() || !root_meta.is_dir() {
            return Err(StoreError::BlobSymlinkRejected);
        }

        let canonical_root = fs::canonicalize(&self.root)?;
        let components: Vec<_> = Path::new(rel_path).components().collect();
        let mut cursor = self.root.clone();

        for (index, component) in components.iter().enumerate() {
            cursor.push(component.as_os_str());
            let is_last = index + 1 == components.len();
            match fs::symlink_metadata(&cursor) {
                Ok(meta) => {
                    if meta.file_type().is_symlink() {
                        return Err(StoreError::BlobSymlinkRejected);
                    }
                    if !is_last && !meta.is_dir() {
                        return Err(StoreError::InvalidBlobPath);
                    }
                    if is_last && meta.is_dir() {
                        return Err(StoreError::InvalidBlobPath);
                    }
                    let resolved = fs::canonicalize(&cursor)?;
                    if !resolved.starts_with(&canonical_root) {
                        return Err(StoreError::BlobSymlinkRejected);
                    }
                }
                Err(err) if err.kind() == std::io::ErrorKind::NotFound => {
                    if !is_last && create_parents {
                        match fs::create_dir(&cursor) {
                            Ok(()) => {}
                            Err(create_err)
                                if create_err.kind() == std::io::ErrorKind::AlreadyExists => {}
                            Err(create_err) => return Err(StoreError::Io(create_err)),
                        }
                        let created_meta = fs::symlink_metadata(&cursor)?;
                        if created_meta.file_type().is_symlink() || !created_meta.is_dir() {
                            return Err(StoreError::BlobSymlinkRejected);
                        }
                        let resolved = fs::canonicalize(&cursor)?;
                        if !resolved.starts_with(&canonical_root) {
                            return Err(StoreError::BlobSymlinkRejected);
                        }
                    } else if !create_parents {
                        return Ok(self.root.join(rel_path));
                    }
                }
                Err(err) => return Err(StoreError::Io(err)),
            }
        }
        Ok(cursor)
    }

    /// Atomically write pre-encrypted `ciphertext` bytes to `rel_path`.
    ///
    /// Each call creates its own exclusively owned temporary file via
    /// `create_new(true)` so concurrent writers never truncate one another.
    pub fn write_atomic(&self, rel_path: &str, ciphertext: &[u8]) -> Result<PathBuf> {
        validate_relative_blob_path(rel_path)?;
        let target = self.verify_existing_chain(rel_path, true)?;
        let parent = target.parent().ok_or(StoreError::InvalidBlobPath)?;
        let file_name = target
            .file_name()
            .and_then(|name| name.to_str())
            .ok_or(StoreError::InvalidBlobPath)?;

        let (mut file, temp_path) = create_exclusive_temp(parent, file_name)?;

        let write_result = (|| -> std::io::Result<()> {
            file.write_all(ciphertext)?;
            file.sync_all()?;
            drop(file);
            fs::rename(&temp_path, &target)?;
            Ok(())
        })();

        if let Err(err) = write_result {
            let _ = fs::remove_file(&temp_path);
            return Err(StoreError::Io(err));
        }

        Ok(target)
    }

    /// Read pre-encrypted bytes stored at `rel_path`.
    pub fn read(&self, rel_path: &str) -> Result<Vec<u8>> {
        validate_relative_blob_path(rel_path)?;
        let target = self.verify_existing_chain(rel_path, false)?;
        let meta = fs::symlink_metadata(&target)?;
        if meta.file_type().is_symlink() || !meta.is_file() {
            return Err(StoreError::BlobSymlinkRejected);
        }
        Ok(fs::read(target)?)
    }

    /// Delete the blob file at `rel_path`, ignoring `NotFound`.
    pub fn delete(&self, rel_path: &str) -> Result<()> {
        validate_relative_blob_path(rel_path)?;
        let target = self.verify_existing_chain(rel_path, false)?;
        match fs::symlink_metadata(&target) {
            Ok(meta) if meta.file_type().is_symlink() => {
                return Err(StoreError::BlobSymlinkRejected);
            }
            Ok(meta) if meta.is_dir() => return Err(StoreError::InvalidBlobPath),
            Ok(_) => {}
            Err(err) if err.kind() == std::io::ErrorKind::NotFound => return Ok(()),
            Err(err) => return Err(StoreError::Io(err)),
        }
        match fs::remove_file(target) {
            Ok(()) => Ok(()),
            Err(err) if err.kind() == std::io::ErrorKind::NotFound => Ok(()),
            Err(err) => Err(StoreError::Io(err)),
        }
    }
}

fn create_exclusive_temp(parent: &Path, file_name: &str) -> Result<(File, PathBuf)> {
    let pid = std::process::id();
    for _ in 0..MAX_TEMP_ATTEMPTS {
        let seq = TEMP_FILE_SEQ.fetch_add(1, Ordering::Relaxed);
        let temp_path = parent.join(format!(".{file_name}.{pid}.{seq}.tmp"));
        match OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temp_path)
        {
            Ok(file) => return Ok((file, temp_path)),
            Err(err) if err.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(err) => return Err(StoreError::Io(err)),
        }
    }
    Err(StoreError::Io(std::io::Error::new(
        std::io::ErrorKind::AlreadyExists,
        "could not allocate unique temporary blob file",
    )))
}

pub(crate) fn upsert_metadata(conn: &Connection, record: &BlobRecord) -> Result<()> {
    validate_relative_blob_path(&record.rel_path)?;
    validate_sha256_hex(&record.sha256_hex)?;

    conn.execute(
        "
        INSERT INTO blob_objects (id, workspace, kind, host_id, rel_path, sha256_hex, size_bytes, created_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
        ON CONFLICT (id) DO UPDATE SET
            workspace = excluded.workspace,
            kind = excluded.kind,
            host_id = excluded.host_id,
            rel_path = excluded.rel_path,
            sha256_hex = excluded.sha256_hex,
            size_bytes = excluded.size_bytes,
            created_at = excluded.created_at;
        ",
        params![
            record.id,
            record.workspace,
            record.kind.as_str(),
            record.host_id,
            record.rel_path,
            record.sha256_hex,
            i64::try_from(record.size_bytes).unwrap_or(i64::MAX),
            i64::try_from(record.created_at).unwrap_or(i64::MAX),
        ],
    )?;
    Ok(())
}

pub(crate) fn get_metadata(conn: &Connection, id: &str) -> Result<Option<BlobRecord>> {
    let row = conn
        .query_row(
            "
            SELECT id, workspace, kind, host_id, rel_path, sha256_hex, size_bytes, created_at
            FROM blob_objects
            WHERE id = ?1;
            ",
            params![id],
            |row| {
                let kind_raw: String = row.get(2)?;
                let size_i64: i64 = row.get(6)?;
                let created_i64: i64 = row.get(7)?;
                Ok((
                    row.get::<_, String>(0)?,
                    row.get::<_, String>(1)?,
                    kind_raw,
                    row.get::<_, Option<String>>(3)?,
                    row.get::<_, String>(4)?,
                    row.get::<_, String>(5)?,
                    u64::try_from(size_i64).unwrap_or(0),
                    u64::try_from(created_i64).unwrap_or(0),
                ))
            },
        )
        .optional()?;

    match row {
        Some((id, workspace, kind_raw, host_id, rel_path, sha256_hex, size_bytes, created_at)) => {
            Ok(Some(BlobRecord {
                id,
                workspace,
                kind: BlobKind::from_db(&kind_raw)?,
                host_id,
                rel_path,
                sha256_hex,
                size_bytes,
                created_at,
            }))
        }
        None => Ok(None),
    }
}

pub(crate) fn list_metadata_by_kind(
    conn: &Connection,
    workspace: &str,
    kind: BlobKind,
) -> Result<Vec<BlobRecord>> {
    let mut stmt = conn.prepare(
        "
        SELECT id, workspace, host_id, rel_path, sha256_hex, size_bytes, created_at
        FROM blob_objects
        WHERE workspace = ?1 AND kind = ?2
        ORDER BY created_at DESC, id ASC;
        ",
    )?;
    let mut rows = stmt.query(params![workspace, kind.as_str()])?;
    let mut items = Vec::new();
    while let Some(row) = rows.next()? {
        let size_i64: i64 = row.get(5)?;
        let created_i64: i64 = row.get(6)?;
        items.push(BlobRecord {
            id: row.get(0)?,
            workspace: row.get(1)?,
            kind,
            host_id: row.get(2)?,
            rel_path: row.get(3)?,
            sha256_hex: row.get(4)?,
            size_bytes: u64::try_from(size_i64).unwrap_or(0),
            created_at: u64::try_from(created_i64).unwrap_or(0),
        });
    }
    Ok(items)
}

pub(crate) fn delete_metadata(conn: &Connection, id: &str) -> Result<Option<String>> {
    let rel_path = conn
        .query_row(
            "SELECT rel_path FROM blob_objects WHERE id = ?1;",
            params![id],
            |row| row.get::<_, String>(0),
        )
        .optional()?;
    if rel_path.is_some() {
        conn.execute("DELETE FROM blob_objects WHERE id = ?1;", params![id])?;
    }
    Ok(rel_path)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn temp_dir(label: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        std::env::temp_dir().join(format!("tiphys-blob-{label}-{nanos}"))
    }

    #[test]
    fn validate_relative_blob_path_should_reject_traversal_and_absolute_paths() {
        assert!(validate_relative_blob_path("incidents/2026/snap-1.enc").is_ok());
        assert!(validate_relative_blob_path("").is_err());
        assert!(validate_relative_blob_path("/etc/passwd").is_err());
        assert!(validate_relative_blob_path("../escape.enc").is_err());
        assert!(validate_relative_blob_path("a/../b.enc").is_err());
        assert!(validate_relative_blob_path("./dot.enc").is_err());
        assert!(validate_relative_blob_path("win\\path.enc").is_err());
        assert!(validate_relative_blob_path("bad\0name.enc").is_err());
    }

    #[test]
    fn validate_sha256_hex_should_require_64_lowercase_hex_chars() {
        let valid = "a".repeat(64);
        assert!(validate_sha256_hex(&valid).is_ok());
        assert!(validate_sha256_hex(&"A".repeat(64)).is_err());
        assert!(validate_sha256_hex(&"a".repeat(63)).is_err());
        assert!(validate_sha256_hex(&format!("{}z", "a".repeat(63))).is_err());
    }

    #[test]
    fn blob_file_store_should_write_read_and_delete_atomically() -> Result<()> {
        let root = temp_dir("atomic");
        let store = BlobFileStore::new(&root);
        let rel = "snapshots/web-01/rev-1.enc";

        store.write_atomic(rel, b"ciphertext-v1")?;
        assert_eq!(store.read(rel)?, b"ciphertext-v1");

        store.write_atomic(rel, b"ciphertext-v2")?;
        assert_eq!(store.read(rel)?, b"ciphertext-v2");

        store.delete(rel)?;
        store.delete(rel)?;
        assert!(store.read(rel).is_err());
        assert!(store.write_atomic("../bad.enc", b"no").is_err());

        let _ = fs::remove_dir_all(&root);
        Ok(())
    }

    #[test]
    fn should_externalize_blob_should_follow_threshold() {
        assert!(!should_externalize_blob(DEFAULT_INLINE_THRESHOLD_BYTES));
        assert!(should_externalize_blob(DEFAULT_INLINE_THRESHOLD_BYTES + 1));
    }

    #[test]
    fn blob_file_store_should_publish_complete_bytes_under_concurrent_writes() -> Result<()> {
        let root = temp_dir("concurrent");
        let store = BlobFileStore::new(&root);
        let rel = "snapshots/shared/rev.enc";
        let payloads: Vec<Vec<u8>> = (0u8..4).map(|b| vec![b + b'a'; 16_384]).collect();

        std::thread::scope(|scope| {
            for payload in &payloads {
                let s = store.clone();
                scope.spawn(move || {
                    for _ in 0..5 {
                        s.write_atomic(rel, payload).unwrap();
                    }
                });
            }
        });

        let final_bytes = store.read(rel)?;
        assert!(payloads.contains(&final_bytes));
        let entries: Vec<_> = fs::read_dir(root.join("snapshots/shared"))?
            .collect::<std::result::Result<Vec<_>, _>>()?;
        assert_eq!(entries.len(), 1);

        let _ = fs::remove_dir_all(&root);
        Ok(())
    }

    #[cfg(unix)]
    #[test]
    fn blob_file_store_should_reject_ancestor_and_leaf_symlinks() -> Result<()> {
        use std::os::unix::fs::symlink;

        let root = temp_dir("symlink-root");
        let outside = temp_dir("symlink-outside");
        fs::create_dir_all(&root)?;
        fs::create_dir_all(&outside)?;
        let secret_file = outside.join("target.enc");
        fs::write(&secret_file, b"outside")?;

        symlink(&outside, root.join("linked"))?;
        symlink(&secret_file, root.join("leaf.enc"))?;

        let store = BlobFileStore::new(&root);
        assert!(matches!(
            store.write_atomic("linked/new.enc", b"no"),
            Err(StoreError::BlobSymlinkRejected)
        ));
        assert!(matches!(
            store.read("linked/target.enc"),
            Err(StoreError::BlobSymlinkRejected)
        ));
        assert!(matches!(
            store.delete("linked/target.enc"),
            Err(StoreError::BlobSymlinkRejected)
        ));
        assert!(matches!(
            store.write_atomic("leaf.enc", b"no"),
            Err(StoreError::BlobSymlinkRejected)
        ));
        assert!(matches!(
            store.read("leaf.enc"),
            Err(StoreError::BlobSymlinkRejected)
        ));
        assert!(matches!(
            store.delete("leaf.enc"),
            Err(StoreError::BlobSymlinkRejected)
        ));
        assert_eq!(fs::read(&secret_file)?, b"outside");

        let _ = fs::remove_dir_all(&root);
        let _ = fs::remove_dir_all(&outside);
        Ok(())
    }
}
