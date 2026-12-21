# Architecture

`tiphys` keeps all domain logic, safety policies, and transport abstractions in pure Rust crates inside `crates/`, isolated from both Tauri and React.

## Dependency Graph

Solid arrows show current workspace dependencies and the desktop IPC boundary. Dotted arrows are proposed integrations. The UI can read local SSH profiles without a transport, keyring or database connection.

```mermaid
flowchart TD
    UI["src/ (React 19 + Vite 8 + Tailwind v4)"]
    TAURI["src-tauri/ (Tauri 2 IPC & Capabilities)"]
    CLI["crates/tiphys-cli/ (clap)"]
    MCP["crates/tiphys-mcp/ (manifest)"]
    SSH["crates/tiphys-ssh/ (traits and models)"]
    STORE["crates/tiphys-store/ (SQLCipher + FTS5 + WAL worker + keyring)"]
    SYNC["crates/tiphys-sync/ (diff + snapshots + reconciliation)"]
    CORE["crates/tiphys-core/ (domain + safety + parsers)"]

    UI -->|"invoke via @tauri-apps/api/core"| TAURI
    TAURI --> CORE
    TAURI -.-> SSH
    TAURI -.-> STORE
    TAURI --> SYNC
    CLI --> CORE
    MCP -.-> CORE
    SSH --> CORE
    STORE --> CORE
```

## Platform boundaries

Use the [platform IDs](FEATURES.md#core-platform-foundations) when planning a change. The final column identifies work that still needs a runtime or an adapter.

| Area | Existing boundary | Next integration |
| :--- | :--- | :--- |
| H1 to H8 | [Connection inventory](../crates/tiphys-core/src/connection.rs), SSH profiles, [inventory repository](../crates/tiphys-store/src/repository.rs), Settings and CLI provider list | Review imports, bind credentials by reference and resolve a verified route. Isolate each non-SSH provider from SSH-specific fields. |
| T1 to T12 | [Pane tree and detached session identity](../crates/tiphys-core/src/terminal.rs), terminal slice and canary state | Attach a PTY adapter, renderer and resize events. Persist layout separately from remote jobs. |
| F1 to F9 | [Locations and transfer capabilities](../crates/tiphys-core/src/files.rs), SFTP trait and [Files workspace](../src/features/files/) | Add local, SFTP and shell adapters. Negotiate resume and atomic rename independently for each destination. |
| N1 to N6 | Tunnel specifications, [sample freshness](../crates/tiphys-core/src/monitoring.rs), monitoring and radar slices | Add opt-in collectors and service adapters. Keep network data and embedded pages outside the privileged IPC surface. |
| A1 to A6 | SQLCipher database, OS keyring, [evidence scope](../crates/tiphys-core/src/access.rs) and sharing policy | Add unlock, organization identity, role resolution and broker-managed active grants. |
| P1 to P5 | Offline tools and [revision reconciliation](../crates/tiphys-sync/src/reconcile.rs) | Encrypt record payloads before a provider receives them. Keep device enrollment, sync, app updates and backups separate. |
| X1 to X6 | CLI, MCP manifest and settings layout | Route external clients through the same broker. Plugins, URI handlers, API listeners, AI providers and MCP transports stay inactive until explicitly configured. |

### Identity and persistence

- **Import.** The existing SSH reader returns `HostProfile` entries keyed by alias. The desktop import view reads profiles only on request. A reviewed import will associate a profile with a stable `TargetId`. Importing must never open a session.
- **Inventory.** Migration 4 adds `inventory` keyed by `(workspace, target_id)`. Folder, tags and alias can change. Switching the provider requires a new target. An unavailable provider can retain its metadata. The migration leaves earlier SSH profiles, command history and snapshots intact. It does not assign them to a workspace automatically.
- **Execution.** Resolve a trusted target, account and identity before dispatch. A provider listing is descriptive only. The Rust registry supplies `list_connection_providers` and `tiphys providers --json` without reading credentials. The planned SSH stack uses `russh` and `russh-sftp` on Tokio.
- **Recovery.** Restore pane geometry independently. Compare a detached session with a fresh observation on the verified route. For transfers, check both the source revision and destination staging state. Sync compares revisions of the same record against their shared base and preserves divergent edits.
- **Delegation.** The broker will resolve principal and current grants from trusted state. `allows_evidence` checks exact scope and expiry for an already redacted artifact. It cannot authorize a shell, return credentials or substitute for authentication. Recheck on delivery and remove revoked grants immediately.

## Layer Rules

- **`tiphys-core`** has zero UI, Tauri, or network dependencies. All safety rules, parsers, detectors, and policy evaluators live here and are unit tested offline.
- **`tiphys-store`** owns local-first persistence behind storage-agnostic repository traits (`InventoryRepository`, `HostConfigRepository`, `BlobMetadataRepository`, `HostRepository`, `CommandMemoryRepository`):
  - **Database:** SQLite
  - **Encryption:** SQLCipher (target `4.22.0`; currently bundled via `sqlcipher-src 420.0.0` because `rusqlite_migration 2.9.0` pins `rusqlite 0.43.0` / `libsqlite3-sys 0.40.0`, upgrade as upstream catches up or link system SQLCipher `4.22.0`)
  - **Rust Driver:** `rusqlite 0.43.0` (`bundled-sqlcipher-vendored-openssl`)
  - **Search:** FTS5 virtual tables with insert/update/delete triggers for command memory
  - **Migrations:** `rusqlite_migration 2.9.0` (`user_version`), including Migration 5 (`host_configs`, `host_tags`, `tunnel_presets`, `runbooks`, `radar_findings`, `blob_objects`, `metric_baselines`)
  - **External Blobs:** Payloads larger than 64 KiB (recordings, incident bundles, large config snapshots) live as pre-encrypted ciphertext files under `BlobFileStore` with atomic rename and path-traversal validation; SQLite stores only metadata and caller-provided SHA-256 hex digest in `blob_objects`
  - **Live Metrics:** High-frequency telemetry stays in `tiphys_core::monitoring::MetricRingBuffer` (bounded RAM ring buffer); only pinned summaries belong in `metric_baselines`
  - **Credentials:** OS Keyring (`keyring 4.2.0` with `v1` feature: macOS Keychain, Windows Credential Manager, Linux Secret Service) returning `Zeroizing<String>`
  - **Concurrency & Hardening:** `WAL` mode (`synchronous = NORMAL`, `foreign_keys = ON`, `temp_store = MEMORY`, `trusted_schema = OFF`, `cache_size = -16000`, `wal_autocheckpoint = 1000`) + single dedicated OS thread (`DatabaseWorker`) communicating via `mpsc` + `oneshot`, plus `checkpoint_and_optimize` and `vault_stats`
  - **Future Team Backend:** PostgreSQL could implement the same repository traits for multi-user team deployments
- **`tiphys-ssh`** defines interfaces and models for async SSH/SFTP transport, multi-host orchestration, tunnels, topology probes, scratchpad relay, and drift snapshot collection behind traits so logic remains mockable.
- **`tiphys-sync`** owns line diffs, revision reconciliation, snapshot metadata/storage traits, and planned vendor-free Git synchronization (`gix`).
- **`tiphys-cli`** calls local core helpers. **`tiphys-mcp`** currently prints a manifest. The planned `rmcp` adapter must use the same Rust policies. MCP must never leak raw SSH private keys or passwords.
- **`src-tauri`** is strictly an IPC and windowing shell. `src-tauri/src/main.rs` remains a thin passthrough to `tiphys_lib::run()` for mobile compatibility.
- **`src/`** follows **Feature-Sliced Design**:
  - `src/app/` owns root shell, navigation registry, and top bar.
  - `src/features/<name>/` owns feature UI, hooks, and public barrel (`index.ts` or `index.tsx`). Features must not import internals from sibling features.
  - `src/shared/` holds typed IPC wrappers (`src/shared/ipc`), cross-feature types (`src/shared/types`), and reusable UI primitives (`src/shared/ui`).

## Desktop layout

[Navigation](../src/app/navigation.ts) maps eight work areas to page IDs, search terms and requirement IDs. [App](../src/app/App.tsx) owns session tabs, the command palette, privacy and panel visibility. [Workspace](../src/app/Workspace.tsx) composes the feature slices. The sidebar selects the work area and the top bar shows its tools. Below 1100 px the sidebar defaults to icons and the host list opens over the terminal. Below 800 px the menu opens as a sheet. The inspector opens on demand at all sizes. The graphite theme uses locally bundled Geist and Geist Mono fonts. Screen privacy hides the mounted workspace without locking it or closing its preview tabs.

Panel toggle buttons use Lucide (`PanelLeft`, `PanelRight`, and `PanelBottom`). The sidebar menu and all other controls retain the custom icons. Each [Tiphys icon](../src/shared/icons/) has its own SVG source. Vite imports the files as React components through [the icon index](../src/shared/icons/index.ts) with SVGR. The icons use a 20-unit grid and share the clipped corners and tapered shapes of the [app mark](../src/shared/ui/mark.svg). The outline inherits text color. The solid detail uses `--signal` on selected controls. Icons are decorative, so each icon-only button supplies its accessible label. See the [icon sheet](images/icons.png) for both sizes.

[Preview data](../src/shared/preview.ts) stays separate from local OpenSSH imports and the vault. A preview selection never grants access. Draft edits, recordings and sample job state remain in memory only. Local actions in Guardrails and Time Machine continue to use typed IPC on desktop.

## Naming Conventions

| Area | Convention | Example |
| :--- | :--- | :--- |
| Rust crates | `kebab-case`, prefixed `tiphys-` | `tiphys-core`, `tiphys-ssh` |
| Rust modules/files | `snake_case` | `key_isolation.rs`, `ssh_config.rs` |
| Rust tests | `fn_should_behavior_when_condition` | `inspect_should_block_destructive_command_on_prod` |
| Tauri commands | `snake_case`, verb-first | `check_command_safety`, `get_config_validator` |
| Frontend feature dirs | `kebab-case` | `src/features/time-machine/` |
| React components | `PascalCase.tsx` | `GuardrailsPanel.tsx`, `TerminalPane.tsx` |
| IPC JSON fields | `camelCase` (`#[serde(rename_all = "camelCase")]`) | `requiresConfirmation`, `redactionCount` |
| Git branches | `<type>/<short-slug>` | `feat/russh-transport`, `fix/ssh-parser-quotes` |
