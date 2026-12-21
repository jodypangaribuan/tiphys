# tiphys

> a terminal cockpit built in rust because my servers deserve better.

Built with **Tauri 2**, **React 19**, **Vite 8**, **Tailwind CSS v4**, and a modular **Rust** Cargo workspace.

## Workspace Layout

```text
tiphys/
├── crates/
│   ├── tiphys-core/   # Host model, ~/.ssh/config parser, secret redaction, prod command firewall
│   ├── tiphys-ssh/    # Async SSH, SFTP, tunnel preset traits (ready for russh + russh-sftp)
│   ├── tiphys-sync/   # Config Time Machine line diffing (ready for encrypted snapshots + gix)
│   ├── tiphys-cli/    # Scriptable CLI companion (`tiphys`)
│   └── tiphys-mcp/    # Scoped MCP server scaffold (ready for rmcp)
├── src-tauri/         # Tauri 2 desktop/mobile shell, capabilities, IPC commands
└── src/               # React 19 + Tailwind CSS v4 + xterm.js cockpit UI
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
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
```

## Roadmap

- [x] Modular Cargo workspace with strict workspace lints
- [x] Tauri 2 shell with least-privilege capabilities and CSP
- [x] `~/.ssh/config` parser (with `# tiphys:ignore`)
- [x] Pastejacking shield, prod command firewall, and secret redactor
- [x] Line diff engine for Config Time Machine
- [ ] Wire `russh` + `russh-sftp` transport and interactive PTY streaming
- [ ] Dual-pane SFTP workspace with atomic transfers and snapshots before save
- [ ] Encrypted local SQLite vault (SQLCipher + Argon2 + ChaCha20-Poly1305 + OS keyring)
- [ ] Anti-lockout dead-man's switch and syntax validators (`nginx -t`, `sshd -t`, etc.)
- [ ] Canary broadcast rollouts and cross-server drift diffs
- [ ] Vendor-free Git sync (`gix`)
- [ ] Scoped MCP server (`rmcp`) for safe AI agent access

## Name

Named after **Tiphys**, the first helmsman of the *Argo*.
