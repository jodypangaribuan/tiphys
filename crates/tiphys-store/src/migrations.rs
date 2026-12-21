//! Versioned schema migrations managed by `rusqlite_migration` (`user_version`).

use crate::error::Result;
use rusqlite::Connection;
use rusqlite_migration::{M, Migrations};

/// Return ordered schema migrations for the local encrypted vault.
#[must_use]
pub fn vault_migrations() -> Migrations<'static> {
    Migrations::new(vec![
        M::up(
            "
            CREATE TABLE IF NOT EXISTS hosts (
                alias TEXT PRIMARY KEY NOT NULL,
                hostname TEXT NOT NULL,
                user TEXT,
                port INTEGER NOT NULL DEFAULT 22,
                identity_file TEXT,
                proxy_jump TEXT,
                environment TEXT NOT NULL,
                source TEXT NOT NULL,
                updated_at INTEGER NOT NULL DEFAULT (unixepoch())
            );
            ",
        ),
        M::up(
            "
            CREATE TABLE IF NOT EXISTS command_memory (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                host_alias TEXT NOT NULL,
                cwd TEXT NOT NULL,
                command TEXT NOT NULL,
                exit_code INTEGER NOT NULL,
                duration_ms INTEGER NOT NULL,
                executed_at INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_command_memory_host_time
                ON command_memory (host_alias, executed_at DESC);

            CREATE VIRTUAL TABLE IF NOT EXISTS command_memory_fts USING fts5(
                command,
                host_alias,
                cwd,
                content='command_memory',
                content_rowid='id'
            );

            CREATE TRIGGER IF NOT EXISTS trg_command_memory_ai
            AFTER INSERT ON command_memory BEGIN
                INSERT INTO command_memory_fts (rowid, command, host_alias, cwd)
                VALUES (new.id, new.command, new.host_alias, new.cwd);
            END;

            CREATE TRIGGER IF NOT EXISTS trg_command_memory_ad
            AFTER DELETE ON command_memory BEGIN
                INSERT INTO command_memory_fts (command_memory_fts, rowid, command, host_alias, cwd)
                VALUES ('delete', old.id, old.command, old.host_alias, old.cwd);
            END;

            CREATE TRIGGER IF NOT EXISTS trg_command_memory_au
            AFTER UPDATE ON command_memory BEGIN
                INSERT INTO command_memory_fts (command_memory_fts, rowid, command, host_alias, cwd)
                VALUES ('delete', old.id, old.command, old.host_alias, old.cwd);
                INSERT INTO command_memory_fts (rowid, command, host_alias, cwd)
                VALUES (new.id, new.command, new.host_alias, new.cwd);
            END;
            ",
        ),
        M::up(
            "
            CREATE TABLE IF NOT EXISTS config_snapshots (
                id TEXT PRIMARY KEY NOT NULL,
                host_alias TEXT NOT NULL,
                remote_path TEXT NOT NULL,
                captured_at INTEGER NOT NULL,
                validator_kind TEXT,
                validation_passed INTEGER,
                ciphertext BLOB NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_config_snapshots_lookup
                ON config_snapshots (host_alias, remote_path, captured_at DESC);
            ",
        ),
        M::up(
            "
            CREATE TABLE inventory (
                workspace TEXT NOT NULL CHECK(length(trim(workspace)) > 0),
                target_id TEXT NOT NULL CHECK(length(trim(target_id)) > 0),
                provider TEXT NOT NULL CHECK(length(trim(provider)) > 0),
                alias TEXT NOT NULL CHECK(length(trim(alias)) > 0),
                folder TEXT NOT NULL,
                tags TEXT NOT NULL CHECK(json_type(tags) = 'array'),
                PRIMARY KEY (workspace, target_id)
            ) WITHOUT ROWID;
            CREATE INDEX inventory_alias ON inventory (workspace, alias COLLATE NOCASE);
            ",
        ),
    ])
}

/// Apply all pending migrations to `conn` and report any error.
pub fn apply_migrations(conn: &mut Connection) -> Result<()> {
    vault_migrations().to_latest(conn)?;
    Ok(())
}
