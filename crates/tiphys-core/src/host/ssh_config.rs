//! Lightweight OpenSSH config parser supporting `Host`, `HostName`, `User`,
//! `Port`, `IdentityFile`, `ProxyJump`, and `# tiphys:ignore`.

use crate::error::{CoreError, Result};
use crate::host::profile::HostProfile;
use std::fs;
use std::path::{Path, PathBuf};

/// Parse an OpenSSH config file from disk into concrete [`HostProfile`] items.
pub fn parse_ssh_config_file(path: &Path) -> Result<Vec<HostProfile>> {
    let contents = fs::read_to_string(path).map_err(|source| CoreError::Io {
        path: path.to_path_buf(),
        source,
    })?;
    let source = path.to_string_lossy();
    Ok(parse_ssh_config(&contents, &source))
}

/// Parse OpenSSH config text into concrete [`HostProfile`] entries.
///
/// Wildcard host blocks (such as `Host *` or `Host *.internal`) are skipped,
/// and any host preceded immediately by `# tiphys:ignore` is omitted.
#[must_use]
pub fn parse_ssh_config(input: &str, source: &str) -> Vec<HostProfile> {
    let mut hosts = Vec::new();
    let mut current: Vec<HostProfile> = Vec::new();
    let mut ignore_next = false;

    for raw_line in input.lines() {
        let trimmed = raw_line.trim();
        if trimmed.is_empty() {
            continue;
        }
        if let Some(comment) = trimmed.strip_prefix('#') {
            if comment.trim().eq_ignore_ascii_case("tiphys:ignore") {
                ignore_next = true;
            }
            continue;
        }

        let Some((key, raw_value)) = split_directive(trimmed) else {
            continue;
        };
        let value = strip_quotes(raw_value);

        if key.eq_ignore_ascii_case("host") {
            flush_hosts(&mut current, &mut hosts);
            if ignore_next {
                ignore_next = false;
                continue;
            }
            for pattern in value.split_whitespace() {
                if is_wildcard(pattern) {
                    continue;
                }
                current.push(HostProfile::new(pattern, source));
            }
            continue;
        }

        ignore_next = false;
        apply_directive(&mut current, key, value);
    }

    flush_hosts(&mut current, &mut hosts);
    hosts
}

fn split_directive(line: &str) -> Option<(&str, &str)> {
    let (key, rest) = if let Some((k, v)) = line.split_once('=') {
        (k.trim(), v.trim())
    } else {
        let idx = line.find(char::is_whitespace)?;
        (&line[..idx], line[idx..].trim())
    };
    if key.is_empty() || rest.is_empty() {
        None
    } else {
        Some((key, rest))
    }
}

fn strip_quotes(value: &str) -> &str {
    value
        .strip_prefix('"')
        .and_then(|s| s.strip_suffix('"'))
        .unwrap_or(value)
}

fn is_wildcard(pattern: &str) -> bool {
    pattern.contains('*') || pattern.contains('?') || pattern.starts_with('!')
}

fn apply_directive(current: &mut [HostProfile], key: &str, value: &str) {
    for host in current {
        if key.eq_ignore_ascii_case("hostname") {
            host.hostname = value.to_owned();
            host.refresh_environment();
        } else if key.eq_ignore_ascii_case("user") {
            host.user = Some(value.to_owned());
        } else if key.eq_ignore_ascii_case("port") {
            if let Ok(port) = value.parse::<u16>() {
                host.port = port;
            }
        } else if key.eq_ignore_ascii_case("identityfile") {
            host.identity_file = Some(PathBuf::from(value));
        } else if key.eq_ignore_ascii_case("proxyjump") {
            host.proxy_jump = Some(value.to_owned());
        }
    }
}

fn flush_hosts(pending: &mut Vec<HostProfile>, out: &mut Vec<HostProfile>) {
    out.append(pending);
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::host::Environment;

    #[test]
    fn parse_ssh_config_should_extract_concrete_hosts_and_skip_ignored() {
        let sample = r#"
            Host *
                ServerAliveInterval 60

            # tiphys:ignore
            Host secret-box
                HostName 10.0.0.99

            Host prod-api-01
                HostName api.example.com
                User deploy
                Port 2222
                IdentityFile ~/.ssh/id_ed25519_prod
                ProxyJump bastion-sg
        "#;

        let parsed = parse_ssh_config(sample, "~/.ssh/config");
        assert_eq!(parsed.len(), 1);
        let host = &parsed[0];
        assert_eq!(host.alias, "prod-api-01");
        assert_eq!(host.hostname, "api.example.com");
        assert_eq!(host.user.as_deref(), Some("deploy"));
        assert_eq!(host.port, 2222);
        assert_eq!(host.proxy_jump.as_deref(), Some("bastion-sg"));
        assert_eq!(host.environment, Environment::Prod);
    }
}
