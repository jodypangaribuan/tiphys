# tiphys

> a terminal cockpit built in rust because my servers deserve better.

Built with **Tauri 2**, **React 19**, **Vite 8**, **Tailwind CSS v4**, and a modular **Rust** Cargo workspace.

The graphite workspace opens with a sample terminal. Explore demo sessions, split panes, the file browser and the host inspector without connecting to a server. The top right panel button opens the inspector. Press **Cmd+K** or **Ctrl+K** to find a host, tool or specification ID such as `H2` or `#8`. Use **Cmd+Shift+B** or **Ctrl+Shift+B** to hide and restore the workspace during a screen share.

In the desktop app, **Hosts > Import & discover** reads local OpenSSH profiles on request. **Security > Guardrails** and **Files > Time Machine** run local inspections and text comparisons. Terminal output, telemetry and remote actions are previews. Closing a view discards its sample edits.

![Tiphys terminal preview with workspace navigation, grouped hosts and command history](docs/images/workspace.png)

## Documentation

- [Platform requirements](docs/FEATURES.md#core-platform-foundations) cover 52 capabilities in seven areas, with implementation status and acceptance examples.
- [Signature workflows](docs/FEATURES.md#at-a-glance) describe the 15 operational features and their owners.
- [Architecture](docs/ARCHITECTURE.md): crate dependency graph, layer rules, and naming conventions
- [Agent & Commit Guidelines](AGENTS.md): coding standards, security rules, installed skills, and commit conventions
- [Docker Setup](docker/README.md): minimal CLI/MCP images and disposable multi-hop SSH sandbox lab

## Workspace Layout

```text
tiphys/
├── crates/
│   ├── tiphys-core/   # Inventory, sessions, files, monitoring, access policies, SSH parser,
│   │                  # validators, output lens, command memory, radar, incident bundles, sharing
│   ├── tiphys-ssh/    # SSH/SFTP interfaces, drift, scratchpad, canary, topology, tunnel models
│   ├── tiphys-store/  # Workspace inventory, SQLite + SQLCipher, FTS5, OS keyring, WAL worker
│   ├── tiphys-sync/   # Line diffs, snapshot interfaces and revision reconciliation
│   ├── tiphys-cli/    # Scriptable CLI companion (`tiphys`)
│   └── tiphys-mcp/    # Scoped MCP server scaffold (`tiphys-mcp`)
├── src-tauri/         # Tauri 2 desktop/mobile shell, capabilities, IPC commands
├── src/               # React 19 + Tailwind CSS v4, feature slices and typed IPC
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
