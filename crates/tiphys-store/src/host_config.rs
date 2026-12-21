//! Rich multi-workspace host configuration persistence (`host_configs` + `host_tags`).
//!
//! No plaintext passwords, passphrases, TOTP seeds, or raw private keys are
//! stored in this table. Only non-secret references (`identity_ref`) are kept.

use crate::error::{Result, StoreError};
use rusqlite::{Connection, params};
use serde_json::Value;

/// Stored non-secret configuration for one host within a workspace.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HostConfigRecord {
    /// Workspace identifier owning this host record.
    pub workspace: String,
    /// Stable host identifier unique inside `workspace`.
    pub id: String,
    /// Friendly display alias.
    pub alias: String,
    /// Protocol identifier (for example `ssh`, `mosh`, `sftp`, `serial`).
    pub protocol: String,
    /// Hostname, IP address, or serial device path.
    pub address: String,
    /// Optional explicit port (`1..=65535`).
    pub port: Option<u16>,
    /// Remote account name (empty for username-less protocols).
    pub username: String,
    /// Custom category identifier referencing UI customization settings.
    pub category_id: String,
    /// Optional folder or subgroup label.
    pub folder: Option<String>,
    /// Optional non-secret operator notes.
    pub notes: Option<String>,
    /// Authentication method label (`key`, `certificate`, `fido2`, `agent`, `password`, `interactive`, `none`).
    pub auth_method: String,
    /// Optional non-secret key path, handle, or keyring reference.
    pub identity_ref: Option<String>,
    /// Strict 1:1 key isolation flag (#4).
    pub key_isolation: bool,
    /// Optional FIDO2 touch policy (`on-connect` or `always`).
    pub fido2_touch: Option<String>,
    /// SSH agent forwarding consent (defaults to `false`).
    pub agent_forwarding: bool,
    /// Host key policy (`strict`, `ask`, or `tofu`).
    pub host_key_policy: String,
    /// Routing kind (`none`, `jump`, `socks5`, `http`, or `command`).
    pub proxy_kind: String,
    /// Comma-separated bastion chain aliases for `proxy_kind = "jump"`.
    pub proxy_jump: Option<String>,
    /// Proxy host for `socks5` or `http`.
    pub proxy_host: Option<String>,
    /// Proxy port for `socks5` or `http`.
    pub proxy_port: Option<u16>,
    /// ProxyCommand template for `proxy_kind = "command"`.
    pub proxy_command: Option<String>,
    /// Validated JSON object holding protocol-specific and session options.
    pub options_json: String,
    /// Per-host firewall override (`inherit`, `strict`, `warn`, or `open`).
    pub firewall_override: String,
    /// Dead-man's switch rollback timer in seconds (`0` disables timer).
    pub deadman_sec: u32,
    /// Opt-in flag for passive drift and expiry radar (#14).
    pub passive_radar: bool,
    /// Whether share-screen redaction starts enabled (#3).
    pub start_redacted: bool,
    /// Normalized tags stored in the `host_tags` join table.
    pub tags: Vec<String>,
}

fn validate_record(record: &HostConfigRecord) -> Result<()> {
    if record.workspace.trim().is_empty()
        || record.id.trim().is_empty()
        || record.alias.trim().is_empty()
        || record.protocol.trim().is_empty()
        || record.address.trim().is_empty()
    {
        return Err(StoreError::InvalidHostConfig(
            "workspace, id, alias, protocol, and address are required",
        ));
    }
    if matches!(record.port, Some(0)) || matches!(record.proxy_port, Some(0)) {
        return Err(StoreError::InvalidHostConfig(
            "port must be between 1 and 65535",
        ));
    }
    let parsed: Value = serde_json::from_str(&record.options_json)?;
    if !parsed.is_object() {
        return Err(StoreError::InvalidHostConfig(
            "options_json must be a JSON object",
        ));
    }
    Ok(())
}

pub(crate) fn upsert(conn: &mut Connection, record: &HostConfigRecord) -> Result<()> {
    validate_record(record)?;

    let tx = conn.transaction()?;
    tx.execute(
        "
        INSERT INTO host_configs (
            workspace, id, alias, protocol, address, port, username, category_id,
            folder, notes, auth_method, identity_ref, key_isolation, fido2_touch,
            agent_forwarding, host_key_policy, proxy_kind, proxy_jump, proxy_host,
            proxy_port, proxy_command, options_json, firewall_override, deadman_sec,
            passive_radar, start_redacted, updated_at
        )
        VALUES (
            ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8,
            ?9, ?10, ?11, ?12, ?13, ?14,
            ?15, ?16, ?17, ?18, ?19,
            ?20, ?21, ?22, ?23, ?24,
            ?25, ?26, unixepoch()
        )
        ON CONFLICT (workspace, id) DO UPDATE SET
            alias = excluded.alias,
            protocol = excluded.protocol,
            address = excluded.address,
            port = excluded.port,
            username = excluded.username,
            category_id = excluded.category_id,
            folder = excluded.folder,
            notes = excluded.notes,
            auth_method = excluded.auth_method,
            identity_ref = excluded.identity_ref,
            key_isolation = excluded.key_isolation,
            fido2_touch = excluded.fido2_touch,
            agent_forwarding = excluded.agent_forwarding,
            host_key_policy = excluded.host_key_policy,
            proxy_kind = excluded.proxy_kind,
            proxy_jump = excluded.proxy_jump,
            proxy_host = excluded.proxy_host,
            proxy_port = excluded.proxy_port,
            proxy_command = excluded.proxy_command,
            options_json = excluded.options_json,
            firewall_override = excluded.firewall_override,
            deadman_sec = excluded.deadman_sec,
            passive_radar = excluded.passive_radar,
            start_redacted = excluded.start_redacted,
            updated_at = unixepoch();
        ",
        params![
            record.workspace,
            record.id,
            record.alias,
            record.protocol,
            record.address,
            record.port.map(i64::from),
            record.username,
            record.category_id,
            record.folder,
            record.notes,
            record.auth_method,
            record.identity_ref,
            i64::from(record.key_isolation),
            record.fido2_touch,
            i64::from(record.agent_forwarding),
            record.host_key_policy,
            record.proxy_kind,
            record.proxy_jump,
            record.proxy_host,
            record.proxy_port.map(i64::from),
            record.proxy_command,
            record.options_json,
            record.firewall_override,
            i64::from(record.deadman_sec),
            i64::from(record.passive_radar),
            i64::from(record.start_redacted),
        ],
    )?;

    tx.execute(
        "DELETE FROM host_tags WHERE workspace = ?1 AND host_id = ?2;",
        params![record.workspace, record.id],
    )?;
    for tag in &record.tags {
        let clean = tag.trim();
        if !clean.is_empty() {
            tx.execute(
                "INSERT OR IGNORE INTO host_tags (workspace, host_id, tag) VALUES (?1, ?2, ?3);",
                params![record.workspace, record.id, clean],
            )?;
        }
    }

    tx.commit()?;
    Ok(())
}

pub(crate) fn list(conn: &Connection, workspace: &str) -> Result<Vec<HostConfigRecord>> {
    let mut stmt = conn.prepare(
        "
        SELECT
            id, alias, protocol, address, port, username, category_id, folder, notes,
            auth_method, identity_ref, key_isolation, fido2_touch, agent_forwarding,
            host_key_policy, proxy_kind, proxy_jump, proxy_host, proxy_port,
            proxy_command, options_json, firewall_override, deadman_sec,
            passive_radar, start_redacted
        FROM host_configs
        WHERE workspace = ?1
        ORDER BY alias COLLATE NOCASE ASC, id ASC;
        ",
    )?;
    let mut rows = stmt.query(params![workspace])?;
    let mut hosts = Vec::new();
    while let Some(row) = rows.next()? {
        let id: String = row.get(0)?;
        let port: Option<i64> = row.get(4)?;
        let proxy_port: Option<i64> = row.get(18)?;
        let deadman: i64 = row.get(22)?;
        hosts.push(HostConfigRecord {
            workspace: workspace.to_owned(),
            id,
            alias: row.get(1)?,
            protocol: row.get(2)?,
            address: row.get(3)?,
            port: port.and_then(|v| u16::try_from(v).ok()),
            username: row.get(5)?,
            category_id: row.get(6)?,
            folder: row.get(7)?,
            notes: row.get(8)?,
            auth_method: row.get(9)?,
            identity_ref: row.get(10)?,
            key_isolation: row.get::<_, i64>(11)? != 0,
            fido2_touch: row.get(12)?,
            agent_forwarding: row.get::<_, i64>(13)? != 0,
            host_key_policy: row.get(14)?,
            proxy_kind: row.get(15)?,
            proxy_jump: row.get(16)?,
            proxy_host: row.get(17)?,
            proxy_port: proxy_port.and_then(|v| u16::try_from(v).ok()),
            proxy_command: row.get(19)?,
            options_json: row.get(20)?,
            firewall_override: row.get(21)?,
            deadman_sec: u32::try_from(deadman).unwrap_or(60),
            passive_radar: row.get::<_, i64>(23)? != 0,
            start_redacted: row.get::<_, i64>(24)? != 0,
            tags: Vec::new(),
        });
    }

    let mut tag_stmt = conn.prepare(
        "SELECT tag FROM host_tags WHERE workspace = ?1 AND host_id = ?2 ORDER BY tag ASC;",
    )?;
    for host in &mut hosts {
        let mut tag_rows = tag_stmt.query(params![workspace, host.id])?;
        while let Some(tag_row) = tag_rows.next()? {
            host.tags.push(tag_row.get(0)?);
        }
    }

    Ok(hosts)
}

pub(crate) fn delete(conn: &Connection, workspace: &str, id: &str) -> Result<bool> {
    let deleted = conn.execute(
        "DELETE FROM host_configs WHERE workspace = ?1 AND id = ?2;",
        params![workspace, id],
    )?;
    Ok(deleted > 0)
}
