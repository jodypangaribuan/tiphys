//! Scoped MCP server entrypoint for tiphys.
//!
//! Planned integration: bind `rmcp` stdio transport exposing read-only and
//! permission-scoped host tools (`list_hosts`, `check_command`, `redact_text`)
//! without ever exposing raw private keys or passwords to AI agents.

use anyhow::Result;
use serde::Serialize;

#[derive(Debug, Serialize)]
struct ServerManifest {
    name: &'static str,
    version: &'static str,
    status: &'static str,
    planned_tools: &'static [&'static str],
}

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::from_default_env())
        .with_writer(std::io::stderr)
        .init();

    let manifest = ServerManifest {
        name: "tiphys-mcp",
        version: env!("CARGO_PKG_VERSION"),
        status: "scaffold",
        planned_tools: &["list_hosts", "check_command", "redact_text", "diff_config"],
    };

    tracing::info!(server = manifest.name, "starting tiphys-mcp scaffold");
    println!("{}", serde_json::to_string_pretty(&manifest)?);
    Ok(())
}
