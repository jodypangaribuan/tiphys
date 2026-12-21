# syntax=docker/dockerfile:1

ARG RUST_IMAGE=lukemathwalker/cargo-chef:0.1.78-rust-1.100.1-trixie
ARG RUNTIME_IMAGE=gcr.io/distroless/cc-debian13:nonroot

FROM ${RUST_IMAGE} AS chef
WORKDIR /app

FROM chef AS planner
COPY --link Cargo.toml clippy.toml rustfmt.toml ./
COPY --link crates ./crates
COPY --link src-tauri/Cargo.toml src-tauri/build.rs ./src-tauri/
RUN mkdir -p src-tauri/src && \
    echo "pub fn run() {}" > src-tauri/src/lib.rs && \
    echo "fn main() {}" > src-tauri/src/main.rs && \
    cargo chef prepare --recipe-path recipe.json

FROM chef AS builder
COPY --link --from=planner /app/recipe.json recipe.json
RUN --mount=type=cache,target=/usr/local/cargo/registry,sharing=locked \
    --mount=type=cache,target=/usr/local/cargo/git,sharing=locked \
    cargo chef cook --release --package tiphys-cli --package tiphys-mcp --recipe-path recipe.json

COPY --link Cargo.toml clippy.toml rustfmt.toml ./
COPY --link crates ./crates
COPY --link src-tauri/Cargo.toml src-tauri/build.rs ./src-tauri/
RUN mkdir -p src-tauri/src && \
    echo "pub fn run() {}" > src-tauri/src/lib.rs && \
    echo "fn main() {}" > src-tauri/src/main.rs

RUN --mount=type=cache,target=/usr/local/cargo/registry,sharing=locked \
    --mount=type=cache,target=/usr/local/cargo/git,sharing=locked \
    cargo build --release --package tiphys-cli --package tiphys-mcp && \
    strip target/release/tiphys target/release/tiphys-mcp

FROM ${RUNTIME_IMAGE} AS cli
LABEL org.opencontainers.image.source="https://github.com/jodypangaribuan/tiphys" \
      org.opencontainers.image.description="tiphys CLI companion"
WORKDIR /app
COPY --link --from=builder --chown=65532:65532 /app/target/release/tiphys /usr/local/bin/tiphys
USER nonroot:nonroot
ENTRYPOINT ["/usr/local/bin/tiphys"]
CMD ["--help"]

FROM ${RUNTIME_IMAGE} AS mcp
LABEL org.opencontainers.image.source="https://github.com/jodypangaribuan/tiphys" \
      org.opencontainers.image.description="tiphys scoped MCP server"
WORKDIR /app
COPY --link --from=builder --chown=65532:65532 /app/target/release/tiphys-mcp /usr/local/bin/tiphys-mcp
USER nonroot:nonroot
ENTRYPOINT ["/usr/local/bin/tiphys-mcp"]
