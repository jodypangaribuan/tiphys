# tiphys Feature Specification

When a service goes down, an operator usually has three questions. **What changed since it worked? Can I try a fix on one host? How will I know it worked?** The 15 features below share enough context to answer those questions without leaving the SSH session.

This is a product proposal. The [implementation baseline](#implementation-baseline) separates existing code from the intended experience. Examples use fictional hosts and synthetic measurements. Suggested defaults and [delivery order](#suggested-delivery-order) are open to testing.

## A five-minute demo

Imagine that one in three requests to `/checkout` returns HTTP 502. The on-call engineer opens `prod-web-03`. The other two web nodes are serving traffic normally.

| Time | Operator action | What tiphys shows |
| :--- | :--- | :--- |
| 02:14 | Choose **Compare with last healthy** in a failed request block (#9, #10). | At 01:52, a direct check on this node returned 200. The last successful check came from this laptop through the same bastion. |
| 02:15 | Add the two healthy peers to Drift Diff (#6). | All three app processes listen on `8080`. Only `web-03` now routes checkout to `8081`. A per-host log path also differs, but it was already different at 01:52. |
| 02:16 | Click the upstream line and choose **Restore this change** (#5). | A one-line draft preserves a newer timeout adjustment. The staged config passes syntax validation. The operator reviews and approves a reload on `web-03` only (#1). |
| 02:17 | Repeat the original read-only check against that node (#8, #9). | The reload exited zero. Three fresh requests now return 200. The two healthy peers have no proposed change. |
| 02:19 | Choose **Hand off** (#13) and **Save investigation** (#10). | A teammate gets the symptom, one-line diff, checks and remaining unknowns. The next responder gets the diagnostic steps without an automatic restore. |

The most useful button in this demo may be **Show why**. Select `8081` to see the old line, the current line, the observed listener and the time of each observation. If listener collection failed, the card says "Port changed. Listener unknown" and offers a scoped recheck. A plausible explanation stays a hypothesis until tested.

### One change, three views

Keep the same local change ID as the operator moves between terminal, editor and incident view. A compact record like this should be readable even after the SSH session ends.

```text
Checkout on prod-web-03                            Verified at 02:17 UTC
Before     GET /checkout/health  502               Last good 01:52 UTC
Change     upstream port         8081 -> 8080      One line, one host
Checks     staged syntax         passed            reload exit 0
After      same host and path    200  200  200     5s apart
Recovery   previous revision     available         review inverse diff
Unknown    customer traffic through the load balancer has not been tested
```

- **Before applying**, show the exact host, account, route, affected resources, proposed edit and recovery options. A command with no known inverse says so up front. Changing targets or editing the draft voids the previous approval.
- **While running**, separate dispatch, process exit and service checks. If the connection drops after dispatch, mark the outcome unknown. Offer a read-only status check before any retry.
- **Afterward**, link the observations to a redacted history entry. Export only the sections the operator selected. Restoring a revision opens a fresh review against current state.

The first version can work entirely from pinned observations. Store a check definition, host identity reference, route, resource, timestamp and redacted result locally. Compare only matching checks. A previous successful shell exit alone cannot establish a healthy baseline. If there is no match, offer **Capture baseline** or **Compare with peer**.

## Implementation baseline

| Present in the workspace | What still needs to be built |
| :--- | :--- |
| [Registered Tauri commands](../src-tauri/src/lib.rs) and [typed client](../src/shared/ipc/client.ts) for host listing, command inspection, redaction, text diffs, validator lookup, lens detection and read-only screening | Live enforcement, remote validation, structured output actions and brokered access. Browser preview uses fallback responses. |
| [SSH](../crates/tiphys-ssh/src/session.rs) and [SFTP](../crates/tiphys-ssh/src/sftp.rs) traits, plus models for drift, transfers, rollout, topology and tunnels | Concrete session lifecycle, authenticated probes, transfers, cancellation and recovery after disconnect. |
| Local helpers for sensitive paths, runbook parameters, failed hops and incident redaction, plus [snapshot metadata and listing](../crates/tiphys-sync/src/snapshot.rs) | Durable encrypted history and snapshots, detached recovery jobs, collectors, cross-feature links and end-to-end verification. |

Follow the [architecture](ARCHITECTURE.md) when adding these behaviors. Keep decisions and comparison rules in `tiphys-core`, network operations in `tiphys-ssh` and revision storage and line diffs in `tiphys-sync`. Tauri exposes typed operations. React presents decisions and collects user intent.

## At a Glance

| # | Feature | Domain | Rust Owner | Frontend Slice |
| :-: | :--- | :--- | :--- | :--- |
| 1 | Pastejacking Shield & Prod Command Firewall | Security & Anti-Blunder | `tiphys-core/src/safety/firewall.rs` | `src/features/guardrails/` |
| 2 | Anti-Lockout Dead-Man's Switch | Security & Anti-Blunder | `tiphys-core/src/safety/deadman.rs` | `src/features/guardrails/` |
| 3 | Real-Time Secret Redaction (Share-Screen Mode) | Security & Anti-Blunder | `tiphys-core/src/safety/redaction.rs` | `src/features/terminal/`, `guardrails/` |
| 4 | Per-Host Key Isolation | Security & Anti-Blunder | `tiphys-core/src/host/key_isolation.rs` | `src/features/hosts/` |
| 5 | Config Time Machine (Diff + Pre-Save Validation) | Files & Configuration | `tiphys-core/src/safety/validator.rs`, `tiphys-sync/src/{diff,snapshot}.rs` | `src/features/time-machine/` |
| 6 | Cross-Server Drift Diff | Files & Configuration | `tiphys-ssh/src/drift.rs`, `tiphys-sync/src/diff.rs` | `src/features/drift/` |
| 7 | Ephemeral Scratchpad / Pipe Antar-Server | Files & Configuration | `tiphys-ssh/src/scratchpad.rs` | `src/features/sftp/` |
| 8 | Canary Broadcast (Staged Rollout) | Terminal & Multi-Host | `tiphys-ssh/src/broadcast.rs` | `src/features/broadcast/` |
| 9 | Smart Output Lens | Terminal & Multi-Host | `tiphys-core/src/lens/detector.rs` | `src/features/terminal/` |
| 10 | Context-Aware Command Memory Graph | Terminal & Multi-Host | `tiphys-core/src/memory/entry.rs` | `src/features/memory/` |
| 11 | Live Jump-Host Topology & Fault Pinpoint | Network, Debugging & Team | `tiphys-ssh/src/topology.rs` | `src/features/topology/` |
| 12 | One-Click Time-Boxed Tunnel Presets | Network, Debugging & Team | `tiphys-ssh/src/tunnel.rs` | `src/features/tunnels/` |
| 13 | Blackbox Incident Snapshot (Auto-Redacted) | Network, Debugging & Team | `tiphys-core/src/incident/bundle.rs` | `src/features/incidents/` |
| 14 | Passive Drift & Expiry Radar (Zero-Agent) | Network, Debugging & Team | `tiphys-core/src/radar/checks.rs` | `src/features/radar/` |
| 15 | Ephemeral "Borrow My Access" (Read-Only TTL Sharing) | Network, Debugging & Team | `tiphys-core/src/sharing/policy.rs` | `src/features/sharing/` |

---

## Core Platform Foundations

The following capabilities describe the target platform. For example, the [current SSH config parser](../crates/tiphys-core/src/host/ssh_config.rs) reads concrete host entries and skips wildcard patterns. Resolving `Include` is planned.

- **Host Inventory & SSH Config:** Host folders/groups, tags, quick search, direct `~/.ssh/config` reading (`Host`, `HostName`, `User`, `Port`, `IdentityFile`, `ProxyJump`, `Include`, `# tiphys:ignore`), and JSON/encrypted export-import.
- **Credentials & Auth:** Password, Ed25519/RSA SSH keys, OS keyring integration (`macOS Keychain`, `Windows Credential Manager`, `Linux Secret Service`), SSH agent forwarding, hardware keys/FIDO2, and multi-hop bastion chaining.
- **Terminal & SFTP:** Fast low-RAM native backend (`russh` + `russh-sftp` on Tokio), multi-tab and split panes, persistent/keepalive sessions, TUI geometry safety (`tmux`, `zellij`, `vim`, `htop`), dual-pane SFTP with recursive drag-and-drop, pause/resume background queue, atomic temp-then-rename transfers, inline code editor with syntax highlighting, file previews, and `chmod`/rename/move/search.
- **Local-First Storage & Sync:** Offline standalone mode with encrypted SQLite (SQLCipher + Argon2 + ChaCha20-Poly1305 + `zeroize`), biometric app lock, optional vendor-free sync (Git via `gix` or user-owned shared folder).
- **Automation & AI Safety**. A scriptable CLI (`tiphys`), protocol links (`ssh://`, `sftp://`) and a scoped MCP server (`tiphys-mcp` via `rmcp`) share the same Rust policies. Open links as previews. Start MCP with selected redacted evidence only. Suggestions enter a draft and cannot grant themselves access or approve execution.

### First session

1. **Import without connecting.** Show where each alias came from, which fields were inferred, and any unsupported directives or conflicting entries. Ask the operator to resolve ambiguity before using a profile for changes. An inferred `dev` tag alone cannot relax production safeguards.
2. **Preview the route.** Show the account, destination, jump hosts and identity labels in one row. Keep the active target visible in every split pane and in the paste review. Switching tabs never moves a pending operation.
3. **Pin one useful check.** After connecting, offer to save a read-only observation such as the expected port for a service. Explain what is retained and let the operator skip history for the session. No background collection starts from importing a host.
4. **Leave cleanly.** Before disconnecting, list active tunnels, pending cleanup, grants and armed recovery jobs. Mark which stop locally and which continue on the host. Reopening a workspace restores layout without replaying commands.

---

## Part 1: Security & Anti-Blunder

### 1. Pastejacking Shield & Prod Command Firewall

- **Problem:** A red `PROD` badge alone does not stop muscle memory or malicious web clipboards. One accidental paste containing hidden ANSI escape codes, trailing newlines, or destructive commands (`rm -rf`, `DROP TABLE`, `reboot`, `docker system prune -a`, `curl | sh`) can destroy production data instantly.
- **User Flow & UX Behavior:**
  1. Intercepts every clipboard paste event (via bracketed paste detection and frontend paste handler) and every submitted command before bytes are forwarded to the remote PTY.
  2. Strips dangerous non-printable control characters and escape sequences while preserving safe whitespace (`\n`, `\r`, `\t`).
  3. Shows a non-dismissive inline guardrail modal whenever rules trigger:
     - On `prod` hosts: both `caution` and `critical` findings hold execution.
     - On `staging` and `dev` hosts: `critical` findings hold execution; `caution` findings warn cleanly.
  4. Confirmation scales with blast radius: hold-to-confirm button for `caution`, or typing the exact target host alias for `critical` commands on `prod`.
  5. Displays the sanitized command side by side with triggered rule tags (`hidden-control-chars`, `multiline-paste`, `destructive-command`, `pipe-to-shell`, `sensitive-command`) so the user sees exactly what would run.
- **Technical Design:**
  - Matching runs in Rust using `aho-corasick` (ASCII case-insensitive) for sub-microsecond latency on interactive input, plus structural checks for control bytes and multiline paste buffers.
  - Rules remain configurable per environment tier in local encrypted settings (with immutable defaults for critical patterns unless explicitly relaxed).
- **Security Invariants & Edge Cases:**
  - Never execute raw clipboard bytes after flagging them; only forward the user-approved sanitized buffer.
  - Guard against obfuscated paste attacks such as `\x1b[201~` (early bracketed-paste breakout) and trailing `\r` / `\n` auto-submit.
  - Support an explicit bypass only for intentional scripting workflows inside `dev` hosts, never silently on `prod`.
- **Ownership & IPC:** `crates/tiphys-core/src/safety/firewall.rs` | `src/features/guardrails/` | IPC: `check_command_safety(command, environment, isPaste) -> FirewallVerdict`.
- **Acceptance Criteria:**
  - Pasting `ls\x1b[201~\nwhoami` strips `\x1b` and raises `hidden-control-chars` + `multiline-paste`.
  - `DROP TABLE users;` on `prod` yields `risk = critical` and `requiresConfirmation = true`.
  - Benign commands such as `systemctl status nginx` pass with `risk = safe` and zero friction.

### 2. Anti-Lockout Dead-Man's Switch

- **Problem:** A subtle syntax or rule error in `/etc/ssh/sshd_config`, `ufw`, `iptables`, `nftables`, or `netplan` drops access and forces emergency console recovery through a cloud provider.
- **User Flow & UX Behavior:**
  1. Editing or applying changes to protected connectivity paths automatically triggers a Dead-Man's Switch pre-flight banner.
  2. Before modifying the remote file, `tiphys` saves a local encrypted snapshot AND stages a remote known-good backup with a countdown timer (default `60s`, user-adjustable `30s` to `300s`).
  3. After the user applies or reloads the service, a persistent countdown pill appears showing remaining seconds and a **Verify & Disarm** button.
  4. `tiphys` opens a **brand-new independent SSH connection** (never reusing the existing multiplexed channel) to prove new logins still succeed.
  5. Only after the fresh probe authenticates cleanly does `tiphys` cancel the remote rollback timer. If the timer expires without verification, the remote rollback script restores the previous config and reloads the service automatically.
- **Technical Design:**
  - Protected path detection lives in `is_lockout_sensitive_path` (`/etc/ssh/sshd_config`, `/etc/ssh/sshd_config.d/`, `/etc/ufw/`, `/etc/iptables/`, `/etc/netplan/`, `/etc/nftables.conf`).
  - Remote rollback job uses an OS-native detached timer (`at`, `systemd-run --on-active=...`, or background `sleep && cp && reload` fallback) armed *before* the destructive reload runs.
- **Security Invariants & Edge Cases:**
  - Existing multiplexed SSH sessions often survive broken `sshd_config` or firewall rules; verification MUST establish a fresh TCP + SSH handshake.
  - Handle unreachable/no-`sudo` environments gracefully by warning upfront that automated remote rollback cannot be armed without sufficient privileges.
  - Clean up staged remote backup files once disarmed so stale configs do not linger.
- **Ownership & IPC:** `crates/tiphys-core/src/safety/deadman.rs` | `crates/tiphys-sync/src/snapshot.rs` | `src/features/guardrails/` | Planned IPC: `arm_deadman_switch`, `verify_and_disarm_deadman`, `trigger_deadman_rollback`.
- **Acceptance Criteria:**
  - Protected paths reliably activate the switch plan; unrelated paths (for example `/var/www/html/index.html`) do not.
  - Simulated failed reconnect after timer expiry restores the exact prior config content.

### 3. Real-Time Secret Redaction (Streamer / Share-Screen Mode)

- **Problem:** Engineers routinely leak API keys, JWTs, `.env` secrets, private keys, internal IPs, and passwords during Zoom/Google Meet screen shares, livestreams, and bug screenshots.
- **User Flow & UX Behavior:**
  1. Single global shortcut (`Cmd/Ctrl+Shift+B`) or top-bar toggle switches Share-Screen Mode on or off across the terminal canvas, inline file editor, diff viewer, and logs.
  2. Matched secrets are visually masked (`[REDACTED]`) or blurred inline while preserving surrounding line structure and readability.
  3. Right-click / selection copy menu exposes explicit **Copy Raw** vs **Copy Redacted** actions (defaulting to **Copy Redacted** while Share-Screen Mode is active).
  4. Optional IPv4/IPv6 masking mode hides sensitive host addresses during public demos or bug reports.
- **Technical Design:**
  - Default rule set in `SecretRedactor` masks PEM private key blocks, JWTs, cloud/developer key prefixes (`AKIA...`, `ghp_...`/`gho_...`/`ghu_...`/`ghs_...`/`ghr_...`, `sk-...`), and sensitive `KEY=VALUE` / `KEY: VALUE` assignments (`password`, `passwd`, `secret`, `api_key`, `access_token`, `auth_token`).
  - Redaction pipeline is reused consistently by Share-Screen Mode, Command Memory indexing (#10), Cross-Server Drift Diff (#6), and Blackbox Incident Snapshots (#13).
- **Security Invariants & Edge Cases:**
  - Pure display/export transform: never modifies remote files or raw terminal scrollback state needed for normal command interaction.
  - Avoid catastrophic regex backtracking (Rust's linear-time `regex` crate prevents ReDoS).
  - Support custom user regex patterns for internal token prefixes (stored locally encrypted).
- **Ownership & IPC:** `crates/tiphys-core/src/safety/redaction.rs` | `src/features/terminal/` & `src/features/guardrails/` | IPC: `redact_secrets(text) -> RedactionResult`.
- **Acceptance Criteria:**
  - Known token formats, PEM blocks, JWTs, and `DATABASE_PASSWORD=...` are replaced with `[REDACTED]` and counted accurately.
  - Non-secret lines remain intact and readable.

### 4. Per-Host Key Isolation

- **Problem:** When a developer manages keys across personal, employer, and client infrastructure, OpenSSH tries multiple agent keys in sequence, triggering `Too many authentication failures` and leaking public-key fingerprints to unrelated servers. Meanwhile, `REMOTE HOST IDENTIFICATION HAS CHANGED` warnings give zero context to distinguish a fresh VPS rebuild from a MITM attack.
- **User Flow & UX Behavior:**
  1. Each host enforces a strict 1:1 `KeyBinding` (`identities_only = true`), offering only the single mapped identity file to that host.
  2. Host sidebar displays a key-isolation indicator showing whether a host has an explicit key bound or needs assignment.
  3. On server host-key change, shows a structured comparison card: old vs new SHA-256 fingerprint, key algorithm change, last trusted date, and contextual assessment (`Trusted`, `FirstSeen`, `LikelyRebuild`, `PotentialMitm`).
- **Technical Design:**
  - `KeyBinding` stores host alias, single identity file path, `identities_only` flag (true by default), and expected SHA-256 server fingerprint.
  - Connection handshake in `tiphys-ssh` disables opportunistic agent key enumeration unless explicitly opted in for a specific bastion host.
- **Security Invariants & Edge Cases:**
  - `PotentialMitm` hard-blocks the connection by default and requires explicit typed confirmation to override.
  - Never send client key A to host B even if host A's key is loaded in the OS SSH agent.
- **Ownership & IPC:** `crates/tiphys-core/src/host/key_isolation.rs` | `src/features/hosts/` | Planned IPC: `get_key_binding`, `set_key_binding`, `verify_host_fingerprint`.
- **Acceptance Criteria:**
  - Connecting to a host with multiple keys in the agent presents only the single bound key.
  - Changed fingerprints surface `PotentialMitm` by default and never silently overwrite trusted records.

---

## Part 2: Smarter Files & Configuration

### 5. Config Time Machine (Diff + Automatic Pre-Save Validation)

- **Problem:** Editing live server configuration files over SFTP gives no revision history, no side-by-side comparison, and no syntax check before reloading services.
- **User Flow & UX Behavior:**
  1. Every save from the inline remote editor automatically creates an encrypted local snapshot (`ConfigSnapshot`) before overwriting the remote file.
  2. Shows a clean line-level visual diff (additions, deletions, line numbers) comparing the current draft against the prior revision or any older snapshot.
  3. Detects file type automatically and runs the matching syntax validator against a staged copy before offering reload/restart (`nginx -t`, `sshd -t`, `visudo -c`, `docker compose config --quiet`, local JSON/YAML parse).
  4. Provides a one-click **Rollback** button restoring any historical revision (which itself creates a new snapshot so rollback is reversible).
- **Technical Design:**
  - Diff generation powered by `similar` (`compute_line_diff`).
  - Validator mapping lives in `validator_for_path`.
  - Snapshot bodies will be encrypted locally with ChaCha20-Poly1305 behind the `SnapshotStore` trait, with keys derived via Argon2 and stored in the OS keyring.
- **Security Invariants & Edge Cases:**
  - Failed syntax validation blocks one-click service reload/restart buttons and highlights error output.
  - Remote writes use atomic temp-file upload plus rename where filesystem permissions allow.
- **Ownership & IPC:** `crates/tiphys-core/src/safety/validator.rs`, `crates/tiphys-sync/src/{diff,snapshot}.rs` | `src/features/time-machine/` | IPC: `diff_config_text`, `get_config_validator`.
- **Acceptance Criteria:**
  - `/etc/nginx/sites-enabled/app.conf` resolves to `nginx -t`, `/etc/ssh/sshd_config` to `sshd -t`, `compose.yaml` to `docker compose config --quiet`.
  - Line diff counts match exact inserted and deleted lines.

### 6. Cross-Server Drift Diff

- **Problem:** Debugging "works in staging, breaks in prod" or divergence between cluster nodes (`node-1` vs `node-2`) wastes time jumping across windows and running repetitive commands.
- **User Flow & UX Behavior:**
  1. Select two hosts (`left` reference, `right` target) and pick categories to compare:
     - Config directories (for example `/etc/nginx`)
     - Environment variables (automatically redacted)
     - Open TCP/UDP listening ports
     - Runtime versions (Node, Rust, Python, Docker, nginx, kernel)
     - Active `systemd` / OpenRC services
  2. Displays a side-by-side matrix highlighting **Only on Left**, **Only on Right**, **Changed**, and **Identical** items, with drill-down into file-level diffs powered by `compute_line_diff`.
- **Technical Design:**
  - `tiphys-ssh::drift` collects normalized `DriftSnapshot` maps per host using read-only commands executed concurrently over Tokio.
  - Environment entries pass through `SecretRedactor` before leaving the host collector boundary.
- **Security Invariants & Edge Cases:**
  - Zero raw secret values appear in drift comparison payloads, exports, or UI state.
  - Read-only collection only; never writes state to either host.
- **Ownership & IPC:** `crates/tiphys-ssh/src/drift.rs`, `crates/tiphys-sync/src/diff.rs` | `src/features/drift/` | Planned IPC: `collect_drift_comparison`.
- **Acceptance Criteria:**
  - Comparing two `DriftSnapshot` structures isolates missing keys and differing values deterministically with secrets redacted.

### 7. Ephemeral Scratchpad / Pipe Antar-Server

- **Problem:** Quickly moving a certificate, JSON payload, long snippet, or small helper file from local machine to a remote server (or between two remote tabs) litters `/home` and `/tmp` with forgotten artifacts containing sensitive data.
- **User Flow & UX Behavior:**
  1. Open Scratchpad drawer or press a send shortcut from any selection/file.
  2. Choose destination mode:
     - **Stdin Pipe:** stream directly into a target command's stdin (zero disk writes on the remote host).
     - **Ephemeral Temp File:** stage at `/tmp/tiphys-<id>` with restricted permissions (`0600`).
  3. Supports **host-to-host relay** directly between two open remote sessions without saving an unencrypted copy locally.
  4. Active temp files appear in a tiny session badge and are deleted automatically when the transfer finishes or when the session closes.
- **Technical Design:**
  - `ScratchpadTransfer` tracks source (`None` for local, `Some(alias)` for remote), destination host, `ScratchpadTarget`, and `delete_on_close` flag.
  - Cleanup registry runs on graceful disconnect and reconciles leftovers on reconnect.
- **Security Invariants & Edge Cases:**
  - Temp files are created with restrictive mode `0600` using unpredictable IDs (no predictable symlink targets).
  - Relay buffers stay in memory and are cleared via `zeroize` once flushed.
- **Ownership & IPC:** `crates/tiphys-ssh/src/scratchpad.rs` | `src/features/sftp/` | Planned IPC: `send_scratchpad`, `list_ephemeral_artifacts`, `cleanup_scratchpad`.
- **Acceptance Criteria:**
  - Closing a session cleanly deletes every tracked `delete_on_close` temp file and reports any artifact that could not be removed.

---

## Part 3: Terminal & Multi-Host Execution

### 8. Canary Broadcast (Rollout Bertahap)

- **Problem:** Classic simultaneous broadcast typing sends one typo or unexpected flag to every server at the same time.
- **User Flow & UX Behavior:**
  1. Select a target host group and designate one host (typically `staging` or a single prod node) as the **canary**.
  2. Enter the command; it first passes through the Prod Command Firewall (#1).
  3. Stage 1 executes on the canary host only and displays exit code, duration, and output preview.
  4. User explicitly clicks **Promote to Remaining Hosts** (or aborts).
  5. Remaining hosts execute with output diffs compared against the canary baseline; any non-zero exit code automatically halts further hosts (`Halted` state).
- **Technical Design:**
  - State machine modeled explicitly in `BroadcastStage` (`Draft`, `CanaryRunning`, `AwaitingPromotion`, `Promoting`, `Halted`, `Completed`).
  - `CanaryRollout` records every `HostOutcome` (`host_alias`, `exit_code`, `output_preview`).
- **Security Invariants & Edge Cases:**
  - Cannot jump directly from `Draft` to `Promoting`; canary completion with exit code `0` is mandatory unless the user explicitly runs single-host mode.
  - Output previews honor Share-Screen Secret Redaction when active.
- **Ownership & IPC:** `crates/tiphys-ssh/src/broadcast.rs` | `src/features/broadcast/` | Planned IPC: `start_canary_rollout`, `promote_canary_rollout`, `abort_canary_rollout`.
- **Acceptance Criteria:**
  - Non-zero canary exit code blocks promotion.
  - Non-zero exit code on a target host during promotion stops subsequent unstarted hosts.

### 9. Smart Output Lens

- **Problem:** Scanning dense text walls from `docker ps`, `ss -tulpn`, `systemctl status`, `df -h`, `ps aux`, or JSON logs slows down debugging and hides direct actions.
- **User Flow & UX Behavior:**
  1. After a supported command finishes, a subtle non-intrusive pill appears above/beside the block (for example `Ports & tunnels`, `Containers table`, `JSON inspector`).
  2. Clicking opens an interactive table/card overlay with instant filtering, sorting, and copy actions.
  3. Actionable rows connect to other features:
     - Clicking port `5432` in `ss -tulpn` opens a quick-create Local SSH Tunnel (`-L 5432:127.0.0.1:5432`).
     - Clicking a container row in `docker ps` offers quick `logs`, `inspect`, or `restart` (guarded by the firewall on `prod`).
     - Clicking a JSON log line expands nested keys cleanly with secret redaction support.
- **Technical Design:**
  - Command and sample-output detection lives in `tiphys-core::lens::detect_output_lens` using fast prefix matching and single-line JSON probing.
  - Dedicated structured parsers normalize each table schema inside `tiphys-core/src/lens/` as implementation progresses.
- **Security Invariants & Edge Cases:**
  - Strictly opt-in overlay: the underlying raw terminal output is never modified or hidden unexpectedly.
  - Unparseable lines fall back cleanly to raw text without crashing the lens UI.
- **Ownership & IPC:** `crates/tiphys-core/src/lens/detector.rs` | `src/features/terminal/` | IPC: `detect_lens(command, sampleOutput) -> Option<OutputLensMatch>`.
- **Acceptance Criteria:**
  - `ss -tulpn`, `docker ps`, `systemctl status`, `df -h`, `ps aux`, and JSON-line outputs are matched cleanly.
  - Plain freeform text returns `None` with zero UI clutter.

### 10. Context-Aware Command Memory Graph

- **Problem:** Standard `Ctrl+R` history is a flat list stripped of host, directory, exit code, and timing context, making it useless for answering "what actually fixed nginx on this server last month?"
- **User Flow & UX Behavior:**
  1. Records every command with `host_alias`, `cwd`, redacted `command`, `exit_code`, `duration_ms`, and `executed_at`.
  2. Search supports structured filters (`host:prod-api`, `exit:0`, `cwd:/etc/nginx`, `failed`, date range) and visually badges past successes vs failures.
  3. One click promotes any command into a reusable **Runbook** by replacing arguments with `{{placeholder}}` variables (for example `systemctl restart {{service}} && systemctl status {{service}} -n {{lines}}`).
  4. Executing a Runbook prompts for placeholder values and still routes the rendered command through the Prod Command Firewall (#1).
- **Technical Design:**
  - `CommandRecord` and `extract_runbook_params` live in `tiphys-core/src/memory/entry.rs`.
  - Persisted locally inside the encrypted SQLite vault (SQLCipher) with FTS search.
- **Security Invariants & Edge Cases:**
  - Commands pass through `SecretRedactor` before indexing so inline passwords/tokens (`TOKEN=... curl ...`) are never stored in searchable history.
- **Ownership & IPC:** `crates/tiphys-core/src/memory/entry.rs` | `src/features/memory/` | Planned IPC: `search_command_memory`, `save_runbook`, `render_runbook`.
- **Acceptance Criteria:**
  - `extract_runbook_params` deduplicates placeholders while preserving declaration order.
  - Failed (`exit_code != 0`) and succeeded (`exit_code == 0`) runs remain clearly distinguishable.

---

## Part 4: Network, Debugging & Team Collaboration

### 11. Live Jump-Host Topology & Fault Pinpoint

- **Problem:** Multi-hop SSH chains (`Laptop -> VPN/Bastion -> Jump2 -> DB`) collapse every failure into a single `Connection timed out`, forcing manual step-by-step troubleshooting.
- **User Flow & UX Behavior:**
  1. Automatically reads `ProxyJump` chains from host profiles and renders an interactive horizontal hop graph.
  2. Each hop displays status (`Healthy`, `Degraded`, `Unreachable`) and live round-trip latency in milliseconds.
  3. When a connection drops or stalls, the broken hop lights up clearly (for example `Jump2 unreachable`, while `Laptop -> Bastion` is `Healthy (18ms)`), pinpointing whether the fault is VPN, bastion, or target.
- **Technical Design:**
  - `TopologyGraph`, `HopNode`, `HopStatus`, and `pinpoint_failed_hop` live in `tiphys-ssh/src/topology.rs`.
  - Sequential hop probes reuse existing SSH transport setup and respect per-host key isolation (#4).
- **Security Invariants & Edge Cases:**
  - Read-only connectivity probes only; never alters routes or firewall rules on intermediate jump hosts.
- **Ownership & IPC:** `crates/tiphys-ssh/src/topology.rs` | `src/features/topology/` | Planned IPC: `probe_host_topology`.
- **Acceptance Criteria:**
  - `pinpoint_failed_hop` accurately returns the earliest `Unreachable` node in the hop chain.

### 12. One-Click Time-Boxed Tunnel Presets

- **Problem:** Manually running multiple `ssh -L` commands per project leads to forgotten open ports, port collisions, and copy-paste mistakes.
- **User Flow & UX Behavior:**
  1. Bundle related tunnels (for example Postgres + Redis + internal dashboard) into a named `TunnelPreset` launched with one click.
  2. Before binding, detects local port collisions and suggests the next free port automatically.
  3. Supports optional TTL auto-expiry (for example `2h`) with automatic teardown and countdown badge.
  4. Displays live bytes in/out throughput per active forward and a quick kill switch per tunnel or whole preset.
- **Technical Design:**
  - `TunnelSpec`, `TunnelMode` (`Local`, `Remote`, `Dynamic`), and `TunnelPreset` live in `tiphys-ssh/src/tunnel.rs`.
  - Managed asynchronously by `tokio` tasks inside `tiphys-ssh`, releasing bound sockets cleanly on TTL expiry or app exit.
- **Security Invariants & Edge Cases:**
  - Local forwards bind strictly to loopback (`127.0.0.1`) by default; exposing on `0.0.0.0` requires an explicit warning confirmation.
- **Ownership & IPC:** `crates/tiphys-ssh/src/tunnel.rs` | `src/features/tunnels/` | Planned IPC: `start_tunnel_preset`, `stop_tunnel_preset`, `list_active_tunnels`.
- **Acceptance Criteria:**
  - Expired presets reliably close underlying sockets and drop out of active tunnels state.

### 13. Blackbox Incident Snapshot (Auto-Redacted)

- **Problem:** When a server spikes CPU or goes slow, responders scramble to run eight separate commands and frequently leak tokens or passwords when pasting logs into Slack, tickets, or AI tools.
- **User Flow & UX Behavior:**
  1. Single **Capture Incident Snapshot** button collects baseline diagnostics concurrently: `uptime`, `free -h`, `df -h`, `ss -tulpn`, recent `dmesg`, top CPU/memory processes, failed `systemd` units, and recent journal/app log tail.
  2. Runs every section through `SecretRedactor` automatically and reports the exact number of masked secrets.
  3. Exports a clean, portable Markdown or JSON bundle ready to drop into post-mortem docs or share with teammates/AI agents.
- **Technical Design:**
  - `IncidentBundle::build_redacted` lives in `tiphys-core/src/incident/bundle.rs` and composes directly with `SecretRedactor`.
- **Security Invariants & Edge Cases:**
  - Strictly read-only diagnostic commands only.
  - Exported bundle records the redaction count and never includes raw unredacted sections unless the user explicitly exports an encrypted local-only copy.
- **Ownership & IPC:** `crates/tiphys-core/src/incident/bundle.rs` | `src/features/incidents/` | Planned IPC: `capture_incident_bundle`, `export_incident_bundle`.
- **Acceptance Criteria:**
  - Any secrets embedded in raw diagnostic output are replaced with `[REDACTED]` and reflected in `redaction_count`.

### 14. Passive Drift & Expiry Radar (Zero-Agent)

- **Problem:** Silent outages from expired TLS certificates, full disks, exhausted inodes, or pending kernel reboots hit teams that do not run dedicated monitoring agents on every box.
- **User Flow & UX Behavior:**
  1. Installs **zero** daemons or agents on remote servers.
  2. When the user opens a normal authenticated SSH session (and radar is enabled for that host), executes a lightweight read-only check bundle in the background:
     - TLS certificate expiry (`< 14 days` warning, `< 3 days` critical)
     - Disk and inode usage (`> 85%` warning, `> 95%` critical)
     - Pending reboot flag (`/var/run/reboot-required`)
  3. Collects findings inside a quiet inbox grouped by host and severity (`Info`, `Warning`, `Critical`) with snooze/acknowledge controls.
- **Technical Design:**
  - Signal types live in `tiphys-core/src/radar/checks.rs` (`RadarKind`, `RadarSeverity`, `RadarFinding`).
- **Security Invariants & Edge Cases:**
  - Zero background polling when disconnected; checks piggyback strictly on user-initiated sessions.
  - Opt-out available per host and globally.
- **Ownership & IPC:** `crates/tiphys-core/src/radar/checks.rs` | `src/features/radar/` | Planned IPC: `list_radar_findings`, `dismiss_radar_finding`.
- **Acceptance Criteria:**
  - Disconnected hosts generate zero network traffic.

### 15. Ephemeral "Borrow My Access" (Read-Only TTL Sharing)

- **Problem:** Sharing access with a teammate or contractor just to inspect logs for 30 minutes often ends up with permanent SSH keys added to `authorized_keys` and forgotten forever.
- **User Flow & UX Behavior:**
  1. Owner generates a temporary grant (`SharePolicy`) scoped to one host alias, an explicit TTL (for example `30m`), optional single-use enforcement, and `read_only = true` by default.
  2. Remote commands run through the owner's brokered session while being filtered by `is_command_allowed_readonly`, allowing safe inspection (`ls`, `cat`, `head`, `tail`, `grep`, `rg`, `journalctl`, `systemctl status`, `df`, `du`, `free`, `uptime`, `ps`, `ss`, `docker ps`, `docker logs`).
  3. When TTL expires (or owner hits **Revoke Now**), the temporary session terminates immediately and the grant becomes invalid.
- **Technical Design:**
  - `SharePolicy` and `is_command_allowed_readonly` live in `tiphys-core/src/sharing/policy.rs`.
  - Command screening rejects shell chaining and injection metacharacters (`;`, `&`, `|`, `>`, `<`, `` ` ``, `$`, `\n`, `\r`) and requires strict command token boundaries.
- **Security Invariants & Edge Cases:**
  - Raw SSH private keys, passphrases, and account passwords NEVER leave the owner's machine or enter the grant token.
  - Every executed command in a shared session is recorded in a local audit log for the owner.
  - Transport layer for remote guest relay requires end-to-end encryption and explicit opt-in (disabled by default until configured).
- **Ownership & IPC:** `crates/tiphys-core/src/sharing/policy.rs` | `src/features/sharing/` | IPC: `check_readonly_command(command) -> bool`.
- **Acceptance Criteria:**
  - `journalctl -u nginx -n 50` is allowed.
  - `cat /etc/passwd; rm -rf /`, `systemctl restart nginx`, and `tail -f app.log > /tmp/out` are all rejected.
