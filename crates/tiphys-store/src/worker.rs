//! Dedicated database worker thread enforcing SQLCipher encryption and WAL mode.
//!
//! SQLite writes are serialized on one OS thread so the Tokio runtime and UI
//! thread never block on disk I/O or lock contention.

use crate::error::{Result, StoreError};
use crate::migrations::apply_migrations;
use crate::repository::{CommandMemoryRepository, HostRepository, InventoryRepository};
use rusqlite::{Connection, params};
use std::path::PathBuf;
use std::sync::mpsc::sync_channel;
use std::thread;
use tiphys_core::{CommandRecord, Environment, HostProfile, connection::InventoryEntry};
use tokio::sync::{mpsc, oneshot};
use zeroize::Zeroizing;

const DEFAULT_CHANNEL_CAPACITY: usize = 64;

/// Configuration used to open the local encrypted SQLCipher vault.
pub struct DatabaseConfig {
    /// Path to the encrypted SQLite database file on disk.
    pub path: PathBuf,
    /// SQLCipher key material cleared from memory when dropped.
    pub encryption_key: Zeroizing<String>,
}

enum DbRequest {
    UpsertEntry {
        entry: InventoryEntry,
        reply: oneshot::Sender<Result<()>>,
    },
    SearchInventory {
        workspace: String,
        query: String,
        reply: oneshot::Sender<Result<Vec<InventoryEntry>>>,
    },
    UpsertHost {
        host: HostProfile,
        reply: oneshot::Sender<Result<()>>,
    },
    ListHosts {
        reply: oneshot::Sender<Result<Vec<HostProfile>>>,
    },
    RecordCommand {
        record: CommandRecord,
        reply: oneshot::Sender<Result<i64>>,
    },
    SearchCommands {
        query: String,
        limit: usize,
        reply: oneshot::Sender<Result<Vec<CommandRecord>>>,
    },
    CipherVersion {
        reply: oneshot::Sender<Result<String>>,
    },
    JournalMode {
        reply: oneshot::Sender<Result<String>>,
    },
}

/// Cloneable async handle communicating with the single SQLCipher WAL worker thread.
#[derive(Clone)]
pub struct DatabaseWorker {
    sender: mpsc::Sender<DbRequest>,
}

impl DatabaseWorker {
    /// Open and migrate the SQLCipher database on a dedicated worker thread.
    /// This waits for migrations. Async callers should start it via a blocking task.
    pub fn spawn(config: DatabaseConfig) -> Result<Self> {
        let (sender, mut receiver) = mpsc::channel::<DbRequest>(DEFAULT_CHANNEL_CAPACITY);
        let (ready_tx, ready_rx) = sync_channel::<Result<()>>(1);

        thread::Builder::new()
            .name("tiphys-db-worker".to_owned())
            .spawn(move || {
                let mut conn = match open_encrypted(&config) {
                    Ok(c) => c,
                    Err(err) => {
                        let _ = ready_tx.send(Err(err));
                        return;
                    }
                };
                drop(config);
                if let Err(err) = apply_migrations(&mut conn) {
                    let _ = ready_tx.send(Err(err));
                    return;
                }
                let _ = ready_tx.send(Ok(()));

                while let Some(request) = receiver.blocking_recv() {
                    handle_request(&conn, request);
                }
            })
            .map_err(StoreError::WorkerSpawn)?;

        match ready_rx.recv() {
            Ok(Ok(())) => Ok(Self { sender }),
            Ok(Err(err)) => Err(err),
            Err(_) => Err(StoreError::WorkerClosed),
        }
    }

    /// Return the linked SQLCipher version string reported by `PRAGMA cipher_version`.
    pub async fn cipher_version(&self) -> Result<String> {
        self.request(|reply| DbRequest::CipherVersion { reply })
            .await
    }

    /// Return the active SQLite journal mode (expected: `wal`).
    pub async fn journal_mode(&self) -> Result<String> {
        self.request(|reply| DbRequest::JournalMode { reply }).await
    }

    // Wait for queue capacity without blocking the executor that owns the caller.
    async fn request<T>(
        &self,
        build: impl FnOnce(oneshot::Sender<Result<T>>) -> DbRequest,
    ) -> Result<T> {
        let (reply, rx) = oneshot::channel();
        self.sender
            .send(build(reply))
            .await
            .map_err(|_| StoreError::WorkerClosed)?;
        rx.await.map_err(|_| StoreError::WorkerClosed)?
    }
}

impl InventoryRepository for DatabaseWorker {
    async fn upsert_entry(&self, entry: InventoryEntry) -> Result<()> {
        self.request(|reply| DbRequest::UpsertEntry { entry, reply })
            .await
    }

    async fn search_inventory(&self, workspace: &str, query: &str) -> Result<Vec<InventoryEntry>> {
        self.request(|reply| DbRequest::SearchInventory {
            workspace: workspace.to_owned(),
            query: query.to_owned(),
            reply,
        })
        .await
    }
}

impl HostRepository for DatabaseWorker {
    async fn upsert_host(&self, host: HostProfile) -> Result<()> {
        self.request(|reply| DbRequest::UpsertHost { host, reply })
            .await
    }

    async fn list_hosts(&self) -> Result<Vec<HostProfile>> {
        self.request(|reply| DbRequest::ListHosts { reply }).await
    }
}

impl CommandMemoryRepository for DatabaseWorker {
    async fn record_command(&self, record: CommandRecord) -> Result<i64> {
        self.request(|reply| DbRequest::RecordCommand { record, reply })
            .await
    }

    async fn search_commands(&self, query: &str, limit: usize) -> Result<Vec<CommandRecord>> {
        self.request(|reply| DbRequest::SearchCommands {
            query: query.to_owned(),
            limit,
            reply,
        })
        .await
    }
}

fn open_encrypted(config: &DatabaseConfig) -> Result<Connection> {
    let conn = Connection::open(&config.path)?;
    conn.pragma_update(None, "key", config.encryption_key.as_str())?;
    conn.execute_batch(
        "
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = NORMAL;
        PRAGMA foreign_keys = ON;
        PRAGMA busy_timeout = 5000;
        ",
    )?;
    // Touch sqlite_master so an invalid key fails fast at startup.
    let _: i64 = conn.query_row("SELECT count(*) FROM sqlite_master;", [], |r| r.get(0))?;
    Ok(conn)
}

fn handle_request(conn: &Connection, request: DbRequest) {
    match request {
        DbRequest::UpsertEntry { entry, reply } => {
            let _ = reply.send(crate::inventory::upsert(conn, &entry));
        }
        DbRequest::SearchInventory {
            workspace,
            query,
            reply,
        } => {
            let _ = reply.send(crate::inventory::search(conn, &workspace, &query));
        }
        DbRequest::UpsertHost { host, reply } => {
            let _ = reply.send(upsert_host_sync(conn, &host));
        }
        DbRequest::ListHosts { reply } => {
            let _ = reply.send(list_hosts_sync(conn));
        }
        DbRequest::RecordCommand { record, reply } => {
            let _ = reply.send(record_command_sync(conn, &record));
        }
        DbRequest::SearchCommands {
            query,
            limit,
            reply,
        } => {
            let _ = reply.send(search_commands_sync(conn, &query, limit));
        }
        DbRequest::CipherVersion { reply } => {
            let res = conn
                .query_row("PRAGMA cipher_version;", [], |r| r.get::<_, String>(0))
                .map_err(StoreError::from);
            let _ = reply.send(res);
        }
        DbRequest::JournalMode { reply } => {
            let res = conn
                .query_row("PRAGMA journal_mode;", [], |r| r.get::<_, String>(0))
                .map_err(StoreError::from);
            let _ = reply.send(res);
        }
    }
}

fn upsert_host_sync(conn: &Connection, host: &HostProfile) -> Result<()> {
    let env = env_to_str(host.environment);
    let identity = host
        .identity_file
        .as_ref()
        .map(|p| p.to_string_lossy().into_owned());

    conn.execute(
        "
        INSERT INTO hosts (alias, hostname, user, port, identity_file, proxy_jump, environment, source, updated_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, unixepoch())
        ON CONFLICT(alias) DO UPDATE SET
            hostname = excluded.hostname,
            user = excluded.user,
            port = excluded.port,
            identity_file = excluded.identity_file,
            proxy_jump = excluded.proxy_jump,
            environment = excluded.environment,
            source = excluded.source,
            updated_at = unixepoch();
        ",
        params![
            host.alias,
            host.hostname,
            host.user,
            i64::from(host.port),
            identity,
            host.proxy_jump,
            env,
            host.source
        ],
    )?;
    Ok(())
}

fn list_hosts_sync(conn: &Connection) -> Result<Vec<HostProfile>> {
    let mut stmt = conn.prepare(
        "
        SELECT alias, hostname, user, port, identity_file, proxy_jump, environment, source
        FROM hosts
        ORDER BY alias ASC;
        ",
    )?;

    let rows = stmt.query_map([], |row| {
        let port_i64: i64 = row.get(3)?;
        let identity: Option<String> = row.get(4)?;
        let env_str: String = row.get(6)?;
        Ok(HostProfile {
            alias: row.get(0)?,
            hostname: row.get(1)?,
            user: row.get(2)?,
            port: u16::try_from(port_i64).unwrap_or(22),
            identity_file: identity.map(PathBuf::from),
            proxy_jump: row.get(5)?,
            environment: str_to_env(&env_str),
            source: row.get(7)?,
        })
    })?;

    rows.collect::<std::result::Result<Vec<_>, _>>()
        .map_err(StoreError::from)
}

fn record_command_sync(conn: &Connection, record: &CommandRecord) -> Result<i64> {
    conn.execute(
        "
        INSERT INTO command_memory (host_alias, cwd, command, exit_code, duration_ms, executed_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6);
        ",
        params![
            record.host_alias,
            record.cwd,
            record.command,
            record.exit_code,
            i64::try_from(record.duration_ms).unwrap_or(i64::MAX),
            i64::try_from(record.executed_at).unwrap_or(i64::MAX),
        ],
    )?;
    Ok(conn.last_insert_rowid())
}

fn search_commands_sync(
    conn: &Connection,
    query: &str,
    limit: usize,
) -> Result<Vec<CommandRecord>> {
    let mut stmt = conn.prepare(
        "
        SELECT m.host_alias, m.cwd, m.command, m.exit_code, m.duration_ms, m.executed_at
        FROM command_memory_fts f
        JOIN command_memory m ON m.id = f.rowid
        WHERE command_memory_fts MATCH ?1
        ORDER BY bm25(command_memory_fts), m.executed_at DESC
        LIMIT ?2;
        ",
    )?;

    let limit_i64 = i64::try_from(limit).unwrap_or(50);
    let rows = stmt.query_map(params![query, limit_i64], |row| {
        let duration_i64: i64 = row.get(4)?;
        let executed_i64: i64 = row.get(5)?;
        Ok(CommandRecord {
            host_alias: row.get(0)?,
            cwd: row.get(1)?,
            command: row.get(2)?,
            exit_code: row.get(3)?,
            duration_ms: u64::try_from(duration_i64).unwrap_or(0),
            executed_at: u64::try_from(executed_i64).unwrap_or(0),
        })
    })?;

    rows.collect::<std::result::Result<Vec<_>, _>>()
        .map_err(StoreError::from)
}

fn env_to_str(env: Environment) -> &'static str {
    match env {
        Environment::Prod => "prod",
        Environment::Staging => "staging",
        Environment::Dev => "dev",
    }
}

fn str_to_env(raw: &str) -> Environment {
    match raw {
        "prod" => Environment::Prod,
        "staging" => Environment::Staging,
        _ => Environment::Dev,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn temp_db_path(label: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        std::env::temp_dir().join(format!("tiphys-store-{label}-{nanos}.sqlite"))
    }

    #[tokio::test]
    async fn worker_should_round_trip_inventory_in_one_workspace() -> Result<()> {
        let worker = DatabaseWorker::spawn(DatabaseConfig {
            path: ":memory:".into(),
            encryption_key: Zeroizing::new("test-only".into()),
        })?;
        let item = InventoryEntry {
            target: tiphys_core::connection::TargetId {
                workspace: "lab".into(),
                id: "one".into(),
            },
            provider: "ssh".into(),
            alias: "test".into(),
            folder: "nodes".into(),
            tags: vec!["web".into()],
        };
        worker.upsert_entry(item.clone()).await?;
        assert_eq!(worker.search_inventory("lab", "web").await?, vec![item]);
        assert!(worker.search_inventory("other", "").await?.is_empty());
        Ok(())
    }

    #[tokio::test]
    async fn worker_should_encrypt_enable_wal_and_search_with_fts5() {
        let path = temp_db_path("fts5");
        let worker = DatabaseWorker::spawn(DatabaseConfig {
            path: path.clone(),
            encryption_key: Zeroizing::new("test-passphrase-for-sqlcipher".to_owned()),
        })
        .unwrap();

        let cipher = worker.cipher_version().await.unwrap();
        assert!(!cipher.is_empty());
        assert_eq!(worker.journal_mode().await.unwrap().to_lowercase(), "wal");

        let mut host = HostProfile::new("prod-api-01", "vault");
        host.hostname = "10.0.0.10".to_owned();
        host.user = Some("deploy".to_owned());
        worker.upsert_host(host).await.unwrap();
        assert_eq!(worker.list_hosts().await.unwrap().len(), 1);

        worker
            .record_command(CommandRecord {
                host_alias: "prod-api-01".to_owned(),
                cwd: "/etc/nginx".to_owned(),
                command: "nginx -t && systemctl reload nginx".to_owned(),
                exit_code: 0,
                duration_ms: 140,
                executed_at: 1_766_000_000,
            })
            .await
            .unwrap();

        let hits = worker.search_commands("nginx", 10).await.unwrap();
        assert_eq!(hits.len(), 1);
        assert_eq!(hits[0].host_alias, "prod-api-01");

        drop(worker);

        let wrong = DatabaseWorker::spawn(DatabaseConfig {
            path: path.clone(),
            encryption_key: Zeroizing::new("wrong-key".to_owned()),
        });
        assert!(wrong.is_err());

        let _ = fs::remove_file(&path);
        let _ = fs::remove_file(path.with_extension("sqlite-wal"));
        let _ = fs::remove_file(path.with_extension("sqlite-shm"));
    }
}
