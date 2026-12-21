# tiphys

> a terminal cockpit built in rust because my servers deserve better.

Built with **Tauri 2**, **React 19**, **Vite 8**, **Tailwind CSS v4**, and a modular **Rust** Cargo workspace.

## Documentation

- [Feature Specification](docs/FEATURES.md): design, invariants, and ownership for all 15 signature features
- [Architecture](docs/ARCHITECTURE.md): crate dependency graph, layer rules, and naming conventions
- [Agent & Commit Guidelines](AGENTS.md): coding standards, security rules, installed skills, and commit conventions
- [Docker Setup](docker/README.md): minimal CLI/MCP images and disposable multi-hop SSH sandbox lab

## Workspace Layout

```text
tiphys/
├── crates/
│   ├── tiphys-core/   # Host/key isolation, SSH config parser, firewall, redaction, dead-man,
│   │                  # validators, output lens, command memory, radar, incident bundles, sharing
│   ├── tiphys-ssh/    # Async SSH/SFTP, drift diff, scratchpad, canary broadcast, topology, tunnels
│   ├── tiphys-store/  # Local-first SQLite + SQLCipher, FTS5, migrations, OS keyring, WAL worker
│   ├── tiphys-sync/   # Config Time Machine line diffing & encrypted snapshot store traits
│   ├── tiphys-cli/    # Scriptable CLI companion (`tiphys`)
│   └── tiphys-mcp/    # Scoped MCP server scaffold (`tiphys-mcp`)
├── src-tauri/         # Tauri 2 desktop/mobile shell, capabilities, IPC commands
├── src/               # Feature-sliced React 19 + Tailwind CSS v4 + xterm.js cockpit UI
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

## Checks

```bash
pnpm typecheck && pnpm build
cargo fmt --all -- --check
cargo clippy --workspace --all-targets --all-features -- -D warnings
cargo test --workspace
```

## Name

Named after **Tiphys**, the first helmsman of the *Argo*.
