# AGENTS.md

Guidelines for AI coding agents and contributors working in `tiphys`.

Read [docs/FEATURES.md](docs/FEATURES.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before designing or modifying features.

## Repository Structure

```text
tiphys/
├── crates/
│   ├── tiphys-core/
│   │   └── src/
│   │       ├── connection.rs # provider catalog and workspace inventory
│   │       ├── terminal.rs  # pane layout and reattachment identity
│   │       ├── files.rs     # locations and transfer capabilities
│   │       ├── monitoring.rs # live sample freshness
│   │       ├── access.rs    # scoped automation evidence
│   │       ├── host/        # profile, ssh_config parser, key_isolation (#4)
│   │       ├── safety/      # firewall (#1), deadman (#2), redaction (#3), validator (#5)
│   │       ├── lens/        # Smart Output Lens detector (#9)
│   │       ├── memory/      # Command Memory Graph & runbooks (#10)
│   │       ├── radar/       # Passive Drift & Expiry Radar (#14)
│   │       ├── incident/    # Blackbox Incident Snapshot (#13)
│   │       └── sharing/     # Borrow My Access read-only TTL policy (#15)
│   ├── tiphys-ssh/
│   │   └── src/             # session, sftp, drift (#6), scratchpad (#7),
│   │                        # broadcast (#8), topology (#11), tunnel (#12)
│   ├── tiphys-store/
│   │   └── src/             # SQLCipher + FTS5, rusqlite_migration, OS keyring,
│   │                        # WAL DatabaseWorker, workspace inventory, repository traits
│   ├── tiphys-sync/
│   │   └── src/             # diff (#5, #6), snapshot (#2, #5), revision reconciliation
│   ├── tiphys-cli/          # clap CLI companion (`tiphys`)
│   └── tiphys-mcp/          # MCP manifest scaffold (`tiphys-mcp`)
├── src-tauri/
│   ├── capabilities/        # least-privilege Tauri 2 capability JSON
│   └── src/commands/        # hosts, safety, sync, ops
├── src/
│   ├── app/                 # App shell, TopBar, navigation registry
│   ├── features/            # feature-sliced UI (one folder per feature)
│   └── shared/              # ipc client, domain types, shared UI primitives
├── docs/                    # FEATURES.md, ARCHITECTURE.md
└── .agents/skills/          # installed project-local agent skills
```

## Installed Skills

Use the relevant skill in `.agents/skills/` whenever working on that layer:
- Rust idioms, linting, ownership, errors: `rust-best-practices`, `rust-async-patterns`
- Tauri 2 commands, IPC, capabilities, security: `tauri-v2`
- React 19 performance and UI quality: `vercel-react-best-practices`, `frontend-design`, `tailwind-v4-shadcn`
- MCP server design: `mcp-builder`
- Docker builds, Compose wiring, and project hygiene: `docker-build-strategies`, `docker-compose-patterns`, `docker-project-foundations`
- Security auditing (SSH, vault, firewall, sharing): `security-review`

## Rust Standards

- Edition 2024 (MSRV 1.100) with strict `[workspace.lints]`: `unsafe_code = "forbid"`, `clippy::all = "deny"`, `clippy::perf = "deny"`, `clippy::unwrap_used = "deny"`, `clippy::expect_used = "deny"`, `clippy::redundant_clone = "deny"`.
- Never call `.unwrap()` or `.expect()` outside tests. Use `thiserror` in libraries and `anyhow` only in binaries (`tiphys-cli`, `tiphys-mcp`).
- Prefer borrowed parameters (`&str`, `&[T]`) in library functions, and owned types in async Tauri commands.
- Use `#[expect(clippy::lint_name, reason = "...")]` instead of `#[allow(...)]`.
- Document public items with `///` doc comments (`missing_docs = "warn"`).
- Name unit tests descriptively: `fn_should_behavior_when_condition`.
- Zero domain logic inside `src-tauri/src/lib.rs` or React components.

## Tauri 2 Security Rules

- Tauri 2 denies permissions by default. Keep `src-tauri/capabilities/default.json` strictly least-privilege.
- Maintain an explicit CSP in `src-tauri/tauri.conf.json`.
- Register every new `#[tauri::command]` inside `tauri::generate_handler![]` in `src-tauri/src/lib.rs`.
- Keep `src-tauri/src/main.rs` as a thin passthrough to `tiphys_lib::run()` for mobile compatibility.
- Use `@tauri-apps/api/core` (`invoke`), never v1 `@tauri-apps/api/tauri`.
- Never hardcode home or app-data paths. Use `app.path()` APIs.
- Never log, persist in plaintext, return over IPC, or expose to MCP any raw SSH private key, password, or unredacted secret.

## Frontend Standards

- Package manager: `pnpm` only (never mix `npm` or `yarn` lockfiles).
- Styling: Tailwind CSS v4 via `@tailwindcss/vite` and `@import "tailwindcss";` in `src/index.css`. Do not create `tailwind.config.js`.
- Follow Feature-Sliced Design: import from `@/features/<name>` barrels, never reach across sibling feature internals.
- Keep IPC wrappers typed in `src/shared/ipc/client.ts` and shared types in `src/shared/types/domain.ts`, matching Rust `#[serde(rename_all = "camelCase")]`.

## Git, Branch & Commit Rules

- **Conventional Commits** required: `<type>(<scope>): <imperative summary>`
  - Allowed types: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `chore`, `build`, `ci`, `security`
  - Recommended scopes: `core`, `ssh`, `store`, `sync`, `cli`, `mcp`, `tauri`, `ui`, `hosts`, `terminal`, `sftp`, `guardrails`, `time-machine`, `drift`, `broadcast`, `memory`, `topology`, `tunnels`, `incidents`, `radar`, `sharing`, `docs`, `ci`, `deps`
  - Keep subject lowercase, imperative mood, max 72 characters, no trailing period.
  - Add a short body explaining *why* (not just *what*) whenever a change spans multiple files or alters behavior/security invariants.
  - Mark breaking changes with `!` (for example `feat(core)!: change vault schema v2`).
- **Atomic commits:** one logical change per commit. Never bundle unrelated refactors, dependency bumps, and feature code together.
- **Branches:** `main` stays green. Work on `<type>/<short-slug>` branches (for example `feat/russh-transport`, `security/deadman-timer`).
- **Forbidden in commits:**
  - Secrets, `.env`, private keys (`*.pem`, `*.key`), SQLite vaults, or `node_modules/` / `target/`.
  - Bypassing hooks or CI (`--no-verify`) without explicit user approval.
  - Em-dash or en-dash characters in repository docs/descriptions (prefer commas, colons, parentheses, or periods).
- **Before every push / PR:**
  - Frontend changes: `pnpm typecheck && pnpm build`
  - Rust changes: `cargo fmt --all -- --check && cargo clippy --workspace --all-targets --all-features -- -D warnings && cargo test --workspace`
  - Security-sensitive changes (SSH auth, key isolation, firewall, redaction, sharing, dead-man's switch): include unit tests covering both allowed and rejected cases.
  - Keep `docs/FEATURES.md` and `docs/ARCHITECTURE.md` accurate when changing feature behavior or crate boundaries.
