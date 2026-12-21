# tiphys

> a terminal cockpit built in rust because my servers deserve better.

Built with **Tauri 2**, **React 19**, **Vite 8**, **Tailwind CSS v4**, and a modular **Rust** Cargo workspace.

The desktop app opens on a local preview **Graphite** login screen, then lands on **Host inventory** (pre-flight manifest and route briefing). Open **New host** to configure targets, authentication methods (no plaintext secrets), routing, session defaults, and safety overrides. Customize the app accent, host categories, and per-host colors under **Settings > Appearance & input**.

All preview hosts and theme preferences stay in browser `localStorage` (`tiphys.preview-hosts.v1` and `tiphys.customization.v1`), completely separate from `~/.ssh/config` and `tiphys-store`. No live SSH session opens in this build.

In the desktop app:
- **Hosts > Import & discover** reads local OpenSSH profiles on request.
- **Security > Guardrails** and **Files > Time Machine** run local inspections and text comparisons via Tauri IPC.
- **Shortcuts:** `Cmd/Ctrl+K` searches hosts, tools, or spec IDs (`H2`, `#8`); `Cmd/Ctrl+Shift+B` toggles screen privacy; `Cmd/Ctrl+Shift+L` locks back to the login screen; the top-right panel button toggles the inspector.

![Tiphys graphite workspace preview with navigation, terminal, and inspector](docs/images/workspace.png)

## Documentation

- [Platform requirements](docs/FEATURES.md#core-platform-foundations): 52 capabilities in seven areas, with implementation status and acceptance examples
- [Signature workflows](docs/FEATURES.md#at-a-glance): 15 operational features and their owners
- [Architecture](docs/ARCHITECTURE.md): crate dependency graph, Migration 5 schema, blob store, layer rules, and naming conventions
- [Agent & Commit Guidelines](AGENTS.md): coding standards, security rules, installed skills, and commit conventions
- [Docker Setup](docker/README.md): minimal CLI/MCP images and disposable multi-hop SSH sandbox lab

## Workspace Layout

```text
tiphys/
├── crates/
│   ├── tiphys-core/   # Inventory, sessions, files, metric ring buffer, access policies, SSH parser,
│   │                  # validators, output lens, command memory, radar, incident bundles, sharing
│   ├── tiphys-ssh/    # SSH/SFTP interfaces, drift, scratchpad, canary, topology, tunnel models
│   ├── tiphys-store/  # SQLite + SQLCipher, FTS5, Migration 5 schema, BlobFileStore, OS keyring, WAL worker
│   ├── tiphys-sync/   # Line diffs, snapshot interfaces, and revision reconciliation
│   ├── tiphys-cli/    # Scriptable CLI companion (`tiphys`)
│   └── tiphys-mcp/    # Scoped MCP server scaffold (`tiphys-mcp`)
├── src-tauri/         # Tauri 2 desktop/mobile shell, capabilities, IPC commands
├── src/               # React 19 + Tailwind CSS v4 (app shell, feature slices, shared stores/IPC)
├── docs/              # Feature specs and architecture docs
└── .agents/skills/    # Project-local agent skills
```

## Quick Start

Prerequisites:
- Node.js 26 LTS (or 24+) and `pnpm` 12
- Rust 1.100+ stable toolchain (`rustup`, `cargo`, `clippy`, `rustfmt`)
- macOS Xcode Command Line Tools (or platform equivalents for Tauri 2)

```bash
pnpm install
pnpm tauri dev
```

Frontend-only preview (without Rust backend):

```bash
pnpm dev
```

Check provider availability locally without opening a connection or reading SSH profiles.

```bash
cargo run --locked -p tiphys-cli -- providers --json
```

## Checks

```bash
pnpm typecheck && pnpm build
cargo fmt --all -- --check
cargo clippy --workspace --all-targets --all-features -- -D warnings
cargo test --workspace
```

## Name

Named after **Tiphys**, the first helmsman of the *Argo*.
