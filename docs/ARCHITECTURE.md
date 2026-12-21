# Architecture

`tiphys` keeps all domain logic, safety policies, and transport abstractions in pure Rust crates inside `crates/`, isolated from both Tauri and React.

## Dependency Graph

```mermaid
flowchart TD
    UI["src/ (React 19 + Vite 8 + Tailwind v4)"]
    TAURI["src-tauri/ (Tauri 2 IPC & Capabilities)"]
    CLI["crates/tiphys-cli/ (clap)"]
    MCP["crates/tiphys-mcp/ (rmcp)"]
    SSH["crates/tiphys-ssh/ (russh + russh-sftp)"]
    STORE["crates/tiphys-store/ (SQLCipher + FTS5 + WAL worker + keyring)"]
    SYNC["crates/tiphys-sync/ (similar + snapshots + gix)"]
    CORE["crates/tiphys-core/ (domain + safety + parsers)"]

    UI -->|"invoke via @tauri-apps/api/core"| TAURI
    TAURI --> CORE
    TAURI --> SSH
    TAURI --> STORE
    TAURI --> SYNC
    CLI --> CORE
    MCP --> CORE
    SSH --> CORE
    STORE --> CORE
    SYNC --> CORE
```

## Layer Rules

- **`tiphys-core`** has zero UI, Tauri, or network dependencies. All safety rules, parsers, detectors, and policy evaluators live here and are unit tested offline.
- **`tiphys-store`** owns local-first persistence behind storage-agnostic repository traits (`HostRepository`, `CommandMemoryRepository`):
  - **Database:** SQLite
  - **Encryption:** SQLCipher (target `4.22.0`; currently bundled via `sqlcipher-src 420.0.0` because `rusqlite_migration 2.9.0` pins `rusqlite 0.43.0` / `libsqlite3-sys 0.40.0`, upgrade as upstream catches up or link system SQLCipher `4.22.0`)
  - **Rust Driver:** `rusqlite 0.43.0` (`bundled-sqlcipher-vendored-openssl`)
  - **Search:** FTS5 virtual tables with insert/update/delete triggers for command memory
  - **Migrations:** `rusqlite_migration 2.9.0` (`user_version`)
  - **Credentials:** OS Keyring (`keyring 4.2.0` with `v1` feature: macOS Keychain, Windows Credential Manager, Linux Secret Service) returning `Zeroizing<String>`
  - **Concurrency:** `WAL` mode + a single dedicated OS thread (`DatabaseWorker`) communicating via `mpsc` + `oneshot` so Tokio and UI threads never block
  - **Future Team Backend:** PostgreSQL implements the same repository traits (`HostRepository`, `CommandMemoryRepository`) for multi-user team deployments
- **`tiphys-ssh`** owns async SSH/SFTP transport, multi-host orchestration, tunnels, topology probes, scratchpad relay, and drift snapshot collection behind traits so logic remains mockable.
- **`tiphys-sync`** owns line diffs, encrypted snapshot metadata/storage traits, and planned vendor-free Git synchronization (`gix`).
- **`tiphys-cli`** and **`tiphys-mcp`** expose thin, scriptable interfaces over the same crates. MCP must never leak raw SSH private keys or passwords.
- **`src-tauri`** is strictly an IPC and windowing shell. `src-tauri/src/main.rs` remains a thin passthrough to `tiphys_lib::run()` for mobile compatibility.
- **`src/`** follows **Feature-Sliced Design**:
  - `src/app/` owns root shell, navigation registry, and top bar.
  - `src/features/<name>/` owns feature UI, hooks, and public barrel (`index.ts` or `index.tsx`). Features must not import internals from sibling features.
  - `src/shared/` holds typed IPC wrappers (`src/shared/ipc`), cross-feature types (`src/shared/types`), and reusable UI primitives (`src/shared/ui`).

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
