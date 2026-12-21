//! Scriptable CLI companion for tiphys.

use anyhow::{Context, Result};
use clap::{Parser, Subcommand, ValueEnum};
use std::io::{self, Read};
use std::path::PathBuf;
use tiphys_core::{
    CommandFirewall, Environment, SecretRedactor, parse_ssh_config_file, validator_for_path,
};

#[derive(Debug, Parser)]
#[command(
    name = "tiphys",
    version,
    about = "a terminal cockpit built in rust because my servers deserve better."
)]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Debug, Subcommand)]
enum Commands {
    /// List connection providers and their availability without reading any host data.
    Providers {
        /// Print machine-readable provider metadata.
        #[arg(long)]
        json: bool,
    },
    /// List hosts discovered from an OpenSSH config file.
    Hosts {
        /// Optional path to SSH config (defaults to `~/.ssh/config`).
        #[arg(long)]
        config: Option<PathBuf>,
        /// Print machine-readable JSON output.
        #[arg(long)]
        json: bool,
    },
    /// Inspect a command string against the pastejacking shield and firewall.
    CheckCmd {
        /// Command text to inspect.
        command: String,
        /// Target environment tier.
        #[arg(long, value_enum, default_value_t = EnvArg::Prod)]
        env: EnvArg,
        /// Treat input as clipboard paste data.
        #[arg(long)]
        paste: bool,
    },
    /// Show the syntax validator recommended for a remote config path.
    Validator {
        /// Remote config file path (for example `/etc/nginx/nginx.conf`).
        path: String,
    },
    /// Redact secrets read from standard input.
    Redact,
}

#[derive(Debug, Clone, Copy, ValueEnum)]
enum EnvArg {
    Prod,
    Staging,
    Dev,
}

impl From<EnvArg> for Environment {
    fn from(value: EnvArg) -> Self {
        match value {
            EnvArg::Prod => Self::Prod,
            EnvArg::Staging => Self::Staging,
            EnvArg::Dev => Self::Dev,
        }
    }
}

fn main() -> Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::from_default_env())
        .init();

    let cli = Cli::parse();

    match cli.command {
        Commands::Providers { json } => {
            use tiphys_core::connection::PROVIDERS;
            if json {
                println!("{}", serde_json::to_string_pretty(PROVIDERS)?);
            } else {
                for item in PROVIDERS {
                    println!("{:<20} {:<14?} {:?}", item.label, item.group, item.status);
                }
            }
        }
        Commands::Hosts { config, json } => {
            let path = match config {
                Some(p) => p,
                None => default_ssh_config_path()?,
            };
            let hosts = parse_ssh_config_file(&path)
                .with_context(|| format!("could not load SSH config from {}", path.display()))?;
            if json {
                println!("{}", serde_json::to_string_pretty(&hosts)?);
            } else {
                for host in hosts {
                    let user = host.user.as_deref().unwrap_or("-");
                    println!(
                        "{:<20} {:?}\t{}@{}:{}",
                        host.alias, host.environment, user, host.hostname, host.port
                    );
                }
            }
        }
        Commands::CheckCmd {
            command,
            env,
            paste,
        } => {
            let verdict = CommandFirewall::new().inspect(&command, env.into(), paste);
            println!("{}", serde_json::to_string_pretty(&verdict)?);
        }
        Commands::Validator { path } => match validator_for_path(&path) {
            Some(spec) => println!("{}", serde_json::to_string_pretty(&spec)?),
            None => println!("null"),
        },
        Commands::Redact => {
            let mut buffer = String::new();
            io::stdin()
                .read_to_string(&mut buffer)
                .context("failed reading stdin")?;
            let result = SecretRedactor::default_rules()?.redact(&buffer);
            print!("{}", result.output);
        }
    }

    Ok(())
}

fn default_ssh_config_path() -> Result<PathBuf> {
    let home = std::env::var_os("HOME")
        .or_else(|| std::env::var_os("USERPROFILE"))
        .context("could not resolve home directory from environment")?;
    Ok(PathBuf::from(home).join(".ssh").join("config"))
}
