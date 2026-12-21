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

# Validate Compose configuration without printing secrets
docker-check:
    docker compose config --quiet

# Build headless CLI container image
docker-cli:
    docker build --target cli -t tiphys-cli:local .

# Build scoped MCP server container image
docker-mcp:
    docker build --target mcp -t tiphys-mcp:local .

# Start disposable multi-hop SSH sandbox lab
sandbox-up:
    docker compose --profile sandbox up --build -d

# Stop disposable SSH sandbox lab (preserves named volumes)
sandbox-down:
    docker compose --profile sandbox down
