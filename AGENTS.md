# AGENTS.md

Guidelines for AI coding agents working in `tiphys`.

## Architecture

- Keep all business logic inside `crates/` (`tiphys-core`, `tiphys-ssh`, `tiphys-sync`). Never put domain logic directly in `src-tauri/src/lib.rs` or React components.
- `src-tauri/src/main.rs` stays a thin passthrough to `tiphys_lib::run()` so mobile targets keep working.
- Register every new `#[tauri::command]` inside `tauri::generate_handler![]` in `src-tauri/src/lib.rs`.

## Rust Standards

- Edition 2024 (MSRV 1.100) with strict `[workspace.lints]` (`unsafe_code = "forbid"`, `clippy::all = "deny"`, `clippy::perf = "deny"`, `clippy::unwrap_used = "deny"`, `clippy::expect_used = "deny"`, `clippy::redundant_clone = "deny"`).
- Never call `.unwrap()` or `.expect()` outside tests. Use `thiserror` in libraries and `anyhow` only in binaries (`tiphys-cli`, `tiphys-mcp`).
- Prefer borrowed parameters (`&str`, `&[T]`) in library functions, and owned parameters in async Tauri commands.
- Use `#[expect(clippy::lint_name, reason = "...")]` instead of `#[allow(...)]`.
- Document public items with `///` doc comments.
- Name unit tests descriptively (`fn_should_behavior_when_condition`).

## Tauri 2 Security Rules

- Tauri 2 denies permissions by default. Update `src-tauri/capabilities/default.json` with least-privilege permissions only.
- Keep an explicit CSP in `src-tauri/tauri.conf.json`.
- Use `@tauri-apps/api/core` (`invoke`), never v1 `@tauri-apps/api/tauri`.
- Never hardcode home or data paths. Use Tauri's `app.path()` APIs.
- Never log, return, or expose raw SSH private keys or passwords over IPC or MCP.

## Frontend Standards

- Package manager: `pnpm` only.
- Styling: Tailwind CSS v4 via `@tailwindcss/vite` and `@import "tailwindcss";` in `src/index.css`. Do not add `tailwind.config.js`.
- Keep IPC wrappers typed in `src/lib/ipc.ts` and shared types aligned with Rust `serde` `camelCase` output.

## Verification Commands

- Frontend: `pnpm typecheck && pnpm build`
- Rust: `cargo fmt --all -- --check && cargo clippy --workspace --all-targets -- -D warnings && cargo test --workspace`
