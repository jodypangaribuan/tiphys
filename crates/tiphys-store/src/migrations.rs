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
        M::up(
            "
            -- Rich multi-workspace host profiles (no raw passwords or private keys).
            CREATE TABLE host_configs (
                workspace TEXT NOT NULL CHECK(length(trim(workspace)) > 0),
                id TEXT NOT NULL CHECK(length(trim(id)) > 0),
                alias TEXT NOT NULL CHECK(length(trim(alias)) > 0),
                protocol TEXT NOT NULL CHECK(length(trim(protocol)) > 0),
                address TEXT NOT NULL CHECK(length(trim(address)) > 0),
                port INTEGER CHECK(port IS NULL OR (port >= 1 AND port <= 65535)),
                username TEXT NOT NULL DEFAULT '',
                category_id TEXT NOT NULL DEFAULT 'development',
                folder TEXT,
                notes TEXT,
                auth_method TEXT NOT NULL DEFAULT 'key',
                identity_ref TEXT,
                key_isolation INTEGER NOT NULL DEFAULT 1 CHECK(key_isolation IN (0, 1)),
                fido2_touch TEXT CHECK(fido2_touch IS NULL OR fido2_touch IN ('on-connect', 'always')),
                agent_forwarding INTEGER NOT NULL DEFAULT 0 CHECK(agent_forwarding IN (0, 1)),
                host_key_policy TEXT NOT NULL DEFAULT 'strict' CHECK(host_key_policy IN ('strict', 'ask', 'tofu')),
                proxy_kind TEXT NOT NULL DEFAULT 'none' CHECK(proxy_kind IN ('none', 'jump', 'socks5', 'http', 'command')),
                proxy_jump TEXT,
                proxy_host TEXT,
                proxy_port INTEGER CHECK(proxy_port IS NULL OR (proxy_port >= 1 AND proxy_port <= 65535)),
                proxy_command TEXT,
                options_json TEXT NOT NULL DEFAULT '{}' CHECK(json_type(options_json) = 'object'),
                firewall_override TEXT NOT NULL DEFAULT 'inherit' CHECK(firewall_override IN ('inherit', 'strict', 'warn', 'open')),
                deadman_sec INTEGER NOT NULL DEFAULT 60 CHECK(deadman_sec >= 0),
                passive_radar INTEGER NOT NULL DEFAULT 1 CHECK(passive_radar IN (0, 1)),
                start_redacted INTEGER NOT NULL DEFAULT 0 CHECK(start_redacted IN (0, 1)),
                updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
                PRIMARY KEY (workspace, id)
            ) WITHOUT ROWID;

            CREATE INDEX idx_host_configs_alias
                ON host_configs (workspace, alias COLLATE NOCASE);
            CREATE INDEX idx_host_configs_category
                ON host_configs (workspace, category_id);

            -- Normalized tag join table for fast tag lookups across hosts.
            CREATE TABLE host_tags (
                workspace TEXT NOT NULL,
                host_id TEXT NOT NULL,
                tag TEXT NOT NULL CHECK(length(trim(tag)) > 0),
                PRIMARY KEY (workspace, host_id, tag),
                FOREIGN KEY (workspace, host_id)
                    REFERENCES host_configs (workspace, id)
                    ON DELETE CASCADE
            ) WITHOUT ROWID;

            CREATE INDEX idx_host_tags_lookup
                ON host_tags (workspace, tag COLLATE NOCASE);

            -- Reusable time-boxed tunnel presets (#12).
            CREATE TABLE tunnel_presets (
                workspace TEXT NOT NULL CHECK(length(trim(workspace)) > 0),
                id TEXT NOT NULL CHECK(length(trim(id)) > 0),
                name TEXT NOT NULL CHECK(length(trim(name)) > 0),
                ttl_minutes INTEGER NOT NULL CHECK(ttl_minutes > 0),
                specs_json TEXT NOT NULL CHECK(json_type(specs_json) = 'array'),
                updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
                PRIMARY KEY (workspace, id)
            ) WITHOUT ROWID;

            -- Parameterized command runbooks (#10 / N2).
            CREATE TABLE runbooks (
                workspace TEXT NOT NULL CHECK(length(trim(workspace)) > 0),
                id TEXT NOT NULL CHECK(length(trim(id)) > 0),
                name TEXT NOT NULL CHECK(length(trim(name)) > 0),
                command_template TEXT NOT NULL CHECK(length(trim(command_template)) > 0),
                params_json TEXT NOT NULL DEFAULT '[]' CHECK(json_type(params_json) = 'array'),
                updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
                PRIMARY KEY (workspace, id)
            ) WITHOUT ROWID;

            -- Zero-agent passive drift and expiry radar inbox (#14).
            CREATE TABLE radar_findings (
                workspace TEXT NOT NULL CHECK(length(trim(workspace)) > 0),
                id TEXT NOT NULL CHECK(length(trim(id)) > 0),
                host_id TEXT NOT NULL,
                kind TEXT NOT NULL CHECK(length(trim(kind)) > 0),
                severity TEXT NOT NULL CHECK(severity IN ('info', 'warning', 'critical')),
                summary TEXT NOT NULL CHECK(length(trim(summary)) > 0),
                observed_at INTEGER NOT NULL DEFAULT (unixepoch()),
                resolved_at INTEGER,
                PRIMARY KEY (workspace, id)
            ) WITHOUT ROWID;

            CREATE INDEX idx_radar_findings_open
                ON radar_findings (workspace, resolved_at, severity, observed_at DESC);

            -- Metadata index for external encrypted blob payloads (recordings, bundles, large snapshots).
            CREATE TABLE blob_objects (
                id TEXT PRIMARY KEY NOT NULL CHECK(length(trim(id)) > 0),
                workspace TEXT NOT NULL CHECK(length(trim(workspace)) > 0),
                kind TEXT NOT NULL CHECK(kind IN ('session_recording', 'incident_bundle', 'config_snapshot')),
                host_id TEXT,
                rel_path TEXT NOT NULL UNIQUE CHECK(length(trim(rel_path)) > 0),
                sha256_hex TEXT NOT NULL CHECK(length(sha256_hex) = 64),
                size_bytes INTEGER NOT NULL CHECK(size_bytes >= 0),
                created_at INTEGER NOT NULL DEFAULT (unixepoch())
            ) WITHOUT ROWID;

            CREATE INDEX idx_blob_objects_kind
                ON blob_objects (workspace, kind, created_at DESC);

            -- Pinned metric baselines only (high-frequency samples stay in RAM ring buffer).
            CREATE TABLE metric_baselines (
                workspace TEXT NOT NULL CHECK(length(trim(workspace)) > 0),
                host_id TEXT NOT NULL,
                metric_key TEXT NOT NULL CHECK(length(trim(metric_key)) > 0),
                summary_json TEXT NOT NULL CHECK(json_type(summary_json) = 'object'),
                pinned_at INTEGER NOT NULL DEFAULT (unixepoch()),
                PRIMARY KEY (workspace, host_id, metric_key)
            ) WITHOUT ROWID;
            ",
        ),
    ])
}

/// Apply all pending migrations to `conn` and report any error.
pub fn apply_migrations(conn: &mut Connection) -> Result<()> {
    vault_migrations().to_latest(conn)?;
    Ok(())
}
