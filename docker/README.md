# Docker Setup

`tiphys` is a native Tauri 2 desktop app, so the GUI (`tiphys-app`) builds directly on the host OS. Docker covers two workflows cleanly:

1. **Minimal container images** for the headless Rust binaries (`Dockerfile` targets `cli` and `mcp`), built with `cargo-chef`, BuildKit cache mounts, and a non-root `distroless` runtime.
2. **Disposable multi-hop SSH sandbox** (`compose.yaml` profile `sandbox`): `sandbox-bastion` bridges an `edge` network (bound to `127.0.0.1:2222` only) to an isolated `internal` network holding `sandbox-staging` and `sandbox-prod`.

## Usage

Validate Compose config without printing interpolated values:

```bash
docker compose config --quiet
```

Build and run headless CLI / MCP images:

```bash
docker build --target cli -t tiphys-cli:local .
docker run --rm tiphys-cli:local check-cmd "rm -rf /" --env prod

docker build --target mcp -t tiphys-mcp:local .
docker run --rm -i tiphys-mcp:local
```

Launch the SSH sandbox lab (requires your own public key mounted via `compose.override.yaml` as `/run/secrets/sandbox_pubkey`; no keys or passwords are baked into images):

```bash
docker compose --profile sandbox up --build -d
docker compose --profile sandbox down
```

Note: never run `docker compose down -v` unless you intentionally want to delete attached volumes.
