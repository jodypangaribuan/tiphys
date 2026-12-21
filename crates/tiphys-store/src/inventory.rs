//! Workspace inventory queries. Only the database worker calls these functions.

use crate::{Result, StoreError};
use rusqlite::{Connection, params};
use tiphys_core::connection::{InventoryEntry, TargetId};

pub(crate) fn upsert(conn: &Connection, entry: &InventoryEntry) -> Result<()> {
    let updated = conn.execute(
        "INSERT INTO inventory (workspace, target_id, provider, alias, folder, tags)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)
         ON CONFLICT (workspace, target_id) DO UPDATE SET
             alias = excluded.alias, folder = excluded.folder, tags = excluded.tags
         WHERE inventory.provider = excluded.provider",
        params![
            entry.target.workspace,
            entry.target.id,
            entry.provider,
            entry.alias,
            entry.folder,
            serde_json::to_string(&entry.tags)?
        ],
    )?;
    if updated == 0 {
        return Err(StoreError::ProviderMismatch);
    }
    Ok(())
}

pub(crate) fn search(
    conn: &Connection,
    workspace: &str,
    query: &str,
) -> Result<Vec<InventoryEntry>> {
    let mut statement = conn.prepare(
        "SELECT target_id, provider, alias, folder, tags FROM inventory
         WHERE workspace = ?1 AND (
             ?2 = '' OR instr(lower(alias), lower(?2)) > 0
             OR instr(lower(folder), lower(?2)) > 0
             OR instr(lower(provider), lower(?2)) > 0
             OR EXISTS (SELECT 1 FROM json_each(tags) WHERE instr(lower(value), lower(?2)) > 0)
         ) ORDER BY alias COLLATE NOCASE, target_id",
    )?;
    let mut rows = statement.query(params![workspace, query.trim()])?;
    let mut entries = Vec::new();
    while let Some(row) = rows.next()? {
        entries.push(InventoryEntry {
            target: TargetId {
                workspace: workspace.to_owned(),
                id: row.get(0)?,
            },
            provider: row.get(1)?,
            alias: row.get(2)?,
            folder: row.get(3)?,
            tags: serde_json::from_str(&row.get::<_, String>(4)?)?,
        });
    }
    Ok(entries)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::vault_migrations;

    #[test]
    fn inventory_should_preserve_legacy_hosts_and_isolate_workspace_edits() -> Result<()> {
        let mut conn = Connection::open_in_memory()?;
        let migrations = vault_migrations();
        migrations.to_version(&mut conn, 3)?;
        conn.execute(
            "INSERT INTO hosts(alias, hostname, port, environment, source)
                      VALUES('web', 'example.invalid', 22, 'dev', 'config')",
            [],
        )?;
        migrations.to_latest(&mut conn)?;
        let mut entry = InventoryEntry {
            target: TargetId {
                workspace: "a".into(),
                id: "1".into(),
            },
            provider: "ssh".into(),
            alias: "web".into(),
            folder: "eu/apps".into(),
            tags: vec!["urgent".into(), "100%".into()],
        };
        upsert(&conn, &entry)?;
        entry.target.workspace = "b".into();
        upsert(&conn, &entry)?;
        entry.alias = "db".into();
        entry.tags.clear();
        upsert(&conn, &entry)?;
        assert_eq!(search(&conn, "a", "urgent")?.len(), 1);
        assert_eq!(search(&conn, "a", "%")?.len(), 1);
        assert!(search(&conn, "b", "%")?.is_empty());
        assert_eq!(search(&conn, "b", "APPS")?[0].alias, "db");
        assert!(search(&conn, "b", "web")?.is_empty());
        assert!(search(&conn, "missing", "")?.is_empty());
        entry.provider = "vnc".into();
        assert!(matches!(
            upsert(&conn, &entry),
            Err(StoreError::ProviderMismatch)
        ));
        assert_eq!(search(&conn, "b", "ssh")?.len(), 1);
        assert_eq!(
            conn.query_row("SELECT alias FROM hosts", [], |row| row.get::<_, String>(0))?,
            "web"
        );
        Ok(())
    }
}
