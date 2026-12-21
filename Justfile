default:
    @just --list

# Install frontend dependencies
install:
    pnpm install

# Run the Tauri 2 desktop app in development mode
dev:
    pnpm tauri dev

# Build production desktop bundles
build:
    pnpm tauri build

# Run frontend typecheck and production build
check-web:
    pnpm typecheck && pnpm build

# Run Rust formatting, clippy, and workspace tests
check-rust:
    cargo fmt --all -- --check
    cargo clippy --workspace --all-targets -- -D warnings
    cargo test --workspace

# Run all checks
check: check-web check-rust
