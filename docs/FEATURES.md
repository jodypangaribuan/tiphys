# tiphys Feature Specification

When a service goes down, an operator usually has three questions. **What changed since it worked? Can I try a fix on one host? How will I know it worked?** The 15 signature features below share enough context to answer those questions without leaving the SSH session.

This is a product proposal. The [implementation baseline](#implementation-baseline) separates existing code from the intended experience. Examples use fictional hosts and synthetic measurements. Suggested defaults and [delivery order](#suggested-delivery-order) are open to testing.

[Demo](#a-five-minute-demo) · [52 platform requirements](#core-platform-foundations) · [15 signature features](#at-a-glance) · [First session](#first-session) · [Prototype evaluation](#how-to-judge-the-prototype)

## A five-minute demo

Imagine that one in three requests to `/checkout/health` returns HTTP 502. The on-call engineer opens `prod-web-03`. The other two web nodes are serving traffic normally.

| Time | Operator action | What tiphys shows |
| :--- | :--- | :--- |
| 02:14 | Choose **Compare with last healthy** in a failed request block (#9, #10). | At 01:52, a direct check through the same bastion returned 200. The operator had pinned the upstream config and listening ports with that check. |
| 02:15 | Add the two healthy peers to Drift Diff (#6). | All three app processes listen on `8080`. Only `prod-web-03` now routes checkout to `8081`. A per-host log path also differs, but it was already different at 01:52. |
| 02:16 | Click the upstream line and choose **Restore this change** (#5). | A one-line draft preserves a newer timeout adjustment. The staged config passes syntax validation. The operator reviews and approves a reload on `prod-web-03` only (#1). |
| 02:17 | Repeat the original read-only check against that node (#8, #9). | The reload exited zero. Three fresh requests now return 200. The other two nodes remain untouched. |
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

A pinned observation is a check result the operator chooses to keep. Use pinned observations as the first source of comparison data. Store a check definition, host identity reference, route, resource, timestamp and redacted result locally. Compare only matching checks. A previous successful shell exit alone cannot establish a healthy baseline. If there is no match, offer **Capture baseline** or **Compare with peer**.

## Implementation baseline

The [desktop layout](ARCHITECTURE.md#desktop-layout) covers the seven platform areas and the signature workflows. Open search with **Cmd+K** or **Ctrl+K** and enter a name or ID, for example `F1` for the file browser or `#11` for topology. Preview screens illustrate workflows without executing remote actions. Status in this document measures underlying functionality separately from the layout.

| Present in the workspace | What still needs to be built |
| :--- | :--- |
| [Registered Tauri commands](../src-tauri/src/lib.rs) and [typed client](../src/shared/ipc/client.ts) for provider availability, host listing, command inspection, redaction, text diffs, validator lookup, lens detection and read-only screening | Live enforcement, remote validation, structured output actions and brokered access. Browser preview uses fallback responses. |
| [SSH](../crates/tiphys-ssh/src/session.rs) and [SFTP](../crates/tiphys-ssh/src/sftp.rs) traits, plus models for drift, transfers, rollout, topology and tunnels | Concrete session lifecycle, authenticated probes, transfers, cancellation and recovery after disconnect. |
| [Encrypted store](../crates/tiphys-store/src/lib.rs) with workspace inventory, host profiles, command search, keyring access and a database worker | Connect the desktop vault lifecycle to the store, including unlock, import review, workspace selection and recovery. |
| Local helpers for sensitive paths, runbook parameters, failed hops and incident redaction, plus [snapshot metadata and listing](../crates/tiphys-sync/src/snapshot.rs) | Durable encrypted history and snapshots, detached recovery jobs, collectors, cross-feature links and end-to-end verification. |

Follow the [architecture](ARCHITECTURE.md) when adding these behaviors. Keep decisions and comparison rules in `tiphys-core`, SSH operations in `tiphys-ssh`, local persistence in `tiphys-store` and revision comparison in `tiphys-sync`. Tauri exposes typed operations. React presents decisions and collects user intent. In the feature sections, **IPC** identifies registered helpers and **Planned IPC** identifies proposed commands.

## At a Glance

| # | Feature | Interaction to try | Rust Owner | Frontend Slice |
| :-: | :--- | :--- | :--- | :--- |
| 1 | [Pastejacking Shield & Prod Command Firewall](#1-pastejacking-shield--prod-command-firewall) | [Review a paste like a diff](#review-a-paste-like-a-diff) | `tiphys-core/src/safety/firewall.rs` | `src/features/guardrails/` |
| 2 | [Anti-Lockout Dead-Man's Switch](#2-anti-lockout-dead-mans-switch) | [Rehearse the lockout](#rehearse-the-lockout) | `tiphys-core/src/safety/deadman.rs` | `src/features/guardrails/` |
| 3 | [Real-Time Secret Redaction (Share-Screen Mode)](#3-real-time-secret-redaction-streamer--share-screen-mode) | [Give the presenter an audience preview](#give-the-presenter-an-audience-preview) | `tiphys-core/src/safety/redaction.rs` | `src/features/terminal/`, `guardrails/` |
| 4 | [Per-Host Key Isolation](#4-per-host-key-isolation) | [Preview the identity at every hop](#preview-the-identity-at-every-hop) | `tiphys-core/src/host/key_isolation.rs` | `src/features/hosts/` |
| 5 | [Config Time Machine (Diff + Pre-Save Validation)](#5-config-time-machine-diff--automatic-pre-save-validation) | [Undo my change and keep theirs](#undo-my-change-and-keep-theirs) | `tiphys-core/src/safety/validator.rs`, `tiphys-sync/src/{diff,snapshot}.rs` | `src/features/time-machine/` |
| 6 | [Cross-Server Drift Diff](#6-cross-server-drift-diff) | [Find the smallest difference that fits the symptom](#find-the-smallest-difference-that-fits-the-symptom) | `tiphys-ssh/src/drift.rs`, `tiphys-sync/src/diff.rs` | `src/features/drift/` |
| 7 | [Ephemeral Scratchpad / Pipe Antar-Server](#7-ephemeral-scratchpad--pipe-antar-server) | [Send a sample instead of the whole file](#send-a-sample-instead-of-the-whole-file) | `tiphys-ssh/src/scratchpad.rs` | `src/features/files/` |
| 8 | [Canary Broadcast (Staged Rollout)](#8-canary-broadcast-rollout-bertahap) | [Stop a rollout even after exit zero](#stop-a-rollout-even-after-exit-zero) | `tiphys-ssh/src/broadcast.rs` | `src/features/broadcast/` |
| 9 | [Smart Output Lens](#9-smart-output-lens) | [Pin a question to a terminal row](#pin-a-question-to-a-terminal-row) | `tiphys-core/src/lens/detector.rs` | `src/features/terminal/` |
| 10 | [Context-Aware Command Memory Graph](#10-context-aware-command-memory-graph) | [Search by recovery, then save the investigation](#search-by-recovery-then-save-the-investigation) | `tiphys-core/src/memory/entry.rs` | `src/features/memory/` |
| 11 | [Live Jump-Host Topology & Fault Pinpoint](#11-live-jump-host-topology--fault-pinpoint) | [Explain a dozen disconnects once](#explain-a-dozen-disconnects-once) | `tiphys-ssh/src/topology.rs` | `src/features/topology/` |
| 12 | [One-Click Time-Boxed Tunnel Presets](#12-one-click-time-boxed-tunnel-presets) | [Show exactly where this connection goes](#show-exactly-where-this-connection-goes) | `tiphys-ssh/src/tunnel.rs` | `src/features/tunnels/` |
| 13 | [Blackbox Incident Snapshot (Auto-Redacted)](#13-blackbox-incident-snapshot-auto-redacted) | [Hand off a timeline with evidence](#hand-off-a-timeline-with-evidence) | `tiphys-core/src/incident/bundle.rs` | `src/features/incidents/` |
| 14 | [Passive Drift & Expiry Radar (Zero-Agent)](#14-passive-drift--expiry-radar-zero-agent) | [Ask whether the next maintenance window is too late](#ask-whether-the-next-maintenance-window-is-too-late) | `tiphys-core/src/radar/checks.rs` | `src/features/radar/` |
| 15 | [Ephemeral "Borrow My Access" (Read-Only TTL Sharing)](#15-ephemeral-borrow-my-access-read-only-ttl-sharing) | [Share a live answer](#share-a-live-answer) | `tiphys-core/src/sharing/policy.rs` | `src/features/sharing/` |

---

## Core Platform Foundations

These 52 requirements define the platform behind the [15 signature features](#at-a-glance). The two lists overlap. For example, T3 defines broadcast input and #8 defines how a production rollout proceeds. Use the lettered IDs for platform work and #1 to #15 for the detailed workflows.

| Area | Requirements | Related workflows |
| :--- | ---: | :--- |
| [Host management and connections](#host-management-and-connections) | 8 | #4, #11 |
| [Terminal and sessions](#terminal-and-sessions) | 12 | #1, #3, #8, #9, #10 |
| [File manager and editor](#file-manager-and-editor) | 9 | #2, #5, #6, #7 |
| [Networking, monitoring and utilities](#networking-monitoring-and-utilities) | 6 | #9, #10, #11, #12, #13, #14 |
| [Security and access](#security-and-access) | 6 | #1, #3, #4, #15 |
| [Operating modes, sync and platforms](#operating-modes-sync-and-platforms) | 5 | #5, #10, #13 |
| [Extensibility, automation and AI](#extensibility-automation-and-ai) | 6 | #1, #3, #10, #15 |

**Partial** means some behavior works in a library, CLI or UI. **Scaffold** means only a model, interface or placeholder exists. **Planned** means the workflow is still a proposal. Each row describes the target behavior. The notes under each table identify the current limits.

### Host management and connections

| ID | Capability | Status | Acceptance example |
| :--- | :--- | :--- | :--- |
| H1 | Host inventory | Partial | Organize hosts in folders and groups, assign tags and search by alias, address or tag. Two workspaces can each contain `web`. Renaming one leaves the other unchanged. |
| H2 | OpenSSH import and live reading | Partial | Read `~/.ssh/config` directly or import a reviewed copy. Resolve `Include`, `Host *` defaults, concrete aliases, `HostName`, `User`, `Port`, `IdentityFile` and `ProxyJump`. Respect `# tiphys:ignore`, report include cycles and show the source of each value. |
| H3 | Vault backup, import and export | Planned | Export non-secret inventory as JSON. Protect portable backups with a passphrase. Preview conflicts and missing device-bound credentials before restore. An invalid backup must leave the current vault intact. |
| H4 | Credential and key vault | Partial | Select a password, Ed25519 or RSA key, smartcard or FIDO2 security key. Show the bound identity for each hop (#4). SSH agent forwarding requires separate consent per destination and starts off. |
| H5 | Multi-hop SSH | Scaffold | Chain bastions and jump hosts. Review each account, identity and server fingerprint. Reject cycles and identify the first failed hop (#11). |
| H6 | Protocol adapters | Scaffold | Provide SSH, Mosh, Serial and Telnet terminals, SCP, SFTP, FTP, WebDAV and SMB transfers, and RDP and VNC desktops. Explain cleartext risks before opt-in FTP or Telnet use. Do not silently switch protocols. |
| H7 | Infrastructure integrations | Scaffold | Select Docker containers, Compose stacks, Kubernetes pods, Proxmox guests and WSL distributions by context. Show the exact cluster, namespace or local instance before acting. |
| H8 | Dynamic provisioning and auto-sync | Planned | Preview additions, replacements and removals from an auto-scaling cloud inventory. Preserve personal tags by provider resource ID. A recycled IP cannot inherit trust or access grants. |

The [inventory repository](../crates/tiphys-store/src/inventory.rs) stores workspace metadata separately from existing SSH profiles. The sidebar filters demo hosts. **Hosts > Import & discover** reads and searches local aliases and hostnames on request. The [parser](../crates/tiphys-core/src/host/ssh_config.rs) skips wildcard patterns and does not expand `Include` yet. The OS keyring adapter exists. **Hosts > Connection types** and `tiphys providers --json` list [provider availability](../crates/tiphys-core/src/connection.rs). No live transport is enabled.

### Terminal and sessions

| ID | Capability | Status | Acceptance example |
| :--- | :--- | :--- | :--- |
| T1 | Native or GPU-accelerated rendering | Planned | Measure input-to-paint latency, memory per idle tab and output throughput on each client. Exercise large logs, wide glyphs and a fallback renderer with acceleration unavailable. |
| T2 | Multi-tab and split panes | Scaffold | Split tabs horizontally and vertically. Keep focus, scrollback, target and dimensions independent per pane. Restore the split tree after restart. |
| T3 | Input broadcast | Scaffold | Compose once for selected sessions, preview the exact recipients and inspect each target (#1). Route production changes through the canary and explicit promotion in #8. |
| T4 | Durable sessions | Partial | Reattach to a verified remote session after network loss or app restart. Preserve working directory, environment and running jobs through a remote multiplexer. Offer a fresh shell when the old one is gone. Never replay input. |
| T5 | Keepalive and TUI layout | Planned | Show stale connections, retry with backoff and send the current pane size on reattach. Resize `tmux`, `zellij`, `screen`, `htop` and `vim` without losing the alternate screen or cursor. |
| T6 | Completion and highlighting | Planned | Suggest commands in the managed composer, highlight syntax and classify output (#9). Accepting a suggestion only edits the draft. Disable suggestions in password prompts. |
| T7 | Timestamps and triggers | Planned | Toggle per-line timestamps. Match text patterns across output chunks, debounce alerts and run approved actions such as notifications or bookmarks. Remote text cannot approve execution. |
| T8 | Session badges | Partial | Keep the account, host and environment visible on each tab and pane. Distinguish production from staging using text as well as color. Flag inferred environments. |
| T9 | Terminfo and shell integration | Planned | Detect missing terminal definitions, preview the files, then auto-push terminfo and shell hooks only to opted-in hosts. Offer removal and a plain terminal fallback. |
| T10 | Session recording | Planned | Start, pause, stop and replay a redacted recording with timing and resize events. Show a recording indicator, omit sensitive input and allow local deletion. |
| T11 | Mobile input row | Planned | Provide Ctrl, Esc, arrows and common tmux symbols. Release a latched modifier on use, focus change or disconnect. |
| T12 | Personalization | Scaffold | Preview theme, font and layout changes. Detect keybinding conflicts, save preferences per workspace and restore defaults. |

The [terminal model](../crates/tiphys-core/src/terminal.rs) represents splits and compares detached session identities. The import view displays inferred environments. The terminal displays example session badges. Live PTY rendering, remote reattachment and persistent preferences still need adapters.

### File manager and editor

| ID | Capability | Status | Acceptance example |
| :--- | :--- | :--- | :--- |
| F1 | Dual-pane browsing | Scaffold | Browse local and remote locations side by side. Each pane retains its own path, selection and navigation history. |
| F2 | Recursive drag and drop | Planned | Upload or download files and folders from the OS or between panes. Preview conflicts, skipped links and the final destination before writing. |
| F3 | Background transfer queue | Partial | Show progress per job and batch. Pause, cancel or resume supported transfers after checking the source revision and staged destination. A changed source requires a fresh copy. |
| F4 | Atomic and safe transfers | Scaffold | Write to a sibling temporary file, verify it and publish by atomic rename when available. Preserve the previous file on failure and disclose unsupported guarantees before overwrite. |
| F5 | Server-to-server transfer | Scaffold | Offer direct transfer when both endpoints support it. Show when the client must relay instead, with separate permissions and cleanup for each endpoint (#7). |
| F6 | Shell-based browsing | Planned | When the SFTP subsystem is missing, offer an explicit shell adapter with a reduced action set. Handle spaces and special characters in names as data. |
| F7 | Inline editor | Planned | Edit remote text with syntax highlighting. Check for concurrent changes, validate the staged file and review its diff before saving (#2, #5). |
| F8 | Inline previews | Planned | Preview images, PDF, audio, video and Markdown with size limits. Block active content and external resource loads by default. |
| F9 | File operations | Planned | Search inside files, change permissions with `chmod`, rename, move or delete. Preview affected paths and report partial failures per item. |

[Files](../src/features/files/) is the shared surface for local and remote locations. The [file contracts](../crates/tiphys-core/src/files.rs) model endpoints and source revision checks. The [SFTP interface](../crates/tiphys-ssh/src/sftp.rs) declares directory listing and transfer capabilities. There is no transfer worker yet.

### Networking, monitoring and utilities

| ID | Capability | Status | Acceptance example |
| :--- | :--- | :--- | :--- |
| N1 | Visual port forwarding | Scaffold | Show bind address, listening side and destination for Local, Remote and Dynamic/SOCKS5 forwarding. Check conflicts and offer timed presets (#12). |
| N2 | Snippets and command runner | Partial | Save a reusable command, fill named parameters, preview the expansion and run it against a selected target. Link the outcome to command memory (#10). |
| N3 | Live host metrics | Partial | Display CPU, RAM, disk, network, uptime and online/offline status with sample age. Show missing data as unknown. Allow live polling to stop independently of passive checks (#14). |
| N4 | Service and process management | Planned | Inspect systemd or OpenRC services, processes and containers. Confirm the exact unit, process or container before a control action and verify the resulting state. |
| N5 | Inline web and widget view | Planned | Open a dashboard beside the terminal in an isolated view without privileged Tauri IPC. Identify its origin and any tunnel it depends on. |
| N6 | External terminal launcher | Planned | Choose an installed terminal and preview the connection destination. Pass structured arguments without credentials. Explain which in-app safeguards end at handoff. |

Current code includes tunnel definitions, runbook parameter extraction and [sample freshness](../crates/tiphys-core/src/monitoring.rs). Monitoring has no live collector. Opening a workspace does not start polling.

### Security and access

| ID | Capability | Status | Acceptance example |
| :--- | :--- | :--- | :--- |
| A1 | Local-first encrypted database | Partial | Keep SQLite encrypted with SQLCipher. Specify separate AES field-level protection for selected sensitive values. For zero-knowledge sync, keep payload keys on trusted clients and document visible metadata and recovery limits. |
| A2 | App lock | Planned | Lock on inactivity or system sleep. Unlock via Face ID, Touch ID, fingerprint or PIN where supported. Hide content and require fresh authorization for pending sensitive actions. |
| A3 | TOTP and passkeys | Planned | Generate time-based 2FA codes locally and support WebAuthn/passkey login. Keep seeds out of history, recording, export previews and automation. |
| A4 | Multi-user organizations and RBAC | Planned | Share hosts by organization, workspace and role. Separate permission to view, connect, modify and delegate. Revoke access without distributing private credentials (#15). |
| A5 | Enterprise identity | Planned | Support enterprise SSO with OIDC and directory integration via LDAP. Preview group-to-role mappings and deny access for unmapped identities. |
| A6 | Granular external permissions | Partial | Bind each grant to a principal, client, workspace, target, operation, artifact and expiry. Check again before returning results. Deny absent, expired or revoked grants. |

[Local storage](../crates/tiphys-store/src/lib.rs) includes SQLCipher, migrations, FTS5, a WAL worker and OS keyring support. Neither field encryption nor a zero-knowledge sync service ships today. The [scope check](../crates/tiphys-core/src/access.rs) covers selected evidence only. It still needs an authenticated broker. Screen privacy hides the workspace and does not lock the vault.

### Operating modes, sync and platforms

| ID | Capability | Status | Acceptance example |
| :--- | :--- | :--- | :--- |
| P1 | Standalone offline mode | Partial | Start without an account or vendor cloud. Read local profiles, inspect drafts and search saved data offline. Queue sync only after explicit enrollment. |
| P2 | Self-hosted sync | Planned | Deploy a private sync server with Docker. Enroll and revoke devices, restore a backup and keep working locally during outages. |
| P3 | Vendor-free encrypted sync | Partial | Sync encrypted records through a Git repository (`gix`), GitHub Gist, a compatible Gitea endpoint or a shared folder via Syncthing, Dropbox, Google Drive, OneDrive or SMB. Preserve both sides of concurrent edits. Exclude live database, WAL and keyring files. |
| P4 | Cross-platform clients | Scaffold | Target macOS, Windows, Linux, Web, iOS and Android. List which transports, key stores and background tasks each build supports. Explain when a web client needs a trusted bridge. |
| P5 | Built-in updater | Planned | Check for signed releases on supported clients. Verify before installation, defer restart during transfers or recovery and preserve a working install on verification failure. |

Local tools run without an account. [Revision reconciliation](../crates/tiphys-sync/src/reconcile.rs) handles divergent edits in memory. No provider uploads data. The Docker lab, browser preview and mobile entry point are development tools. They do not constitute a sync server or feature-complete clients.

### Extensibility, automation and AI

| ID | Capability | Status | Acceptance example |
| :--- | :--- | :--- | :--- |
| X1 | Sandboxed extensions | Planned | Enable plugins per workspace, review requested permissions and revoke them on disable. A denied capability must remain unavailable to the plugin. |
| X2 | Config as code | Planned | Validate a declarative workspace file, preview changes and apply them idempotently. Evaluate restricted Lua as an optional format. Keep credentials in the keyring and reference them by ID. |
| X3 | CLI companion and REST API bridge | Partial | Offer scriptable operations with structured results and predictable errors. Keep the API bridge disabled until explicitly configured and scoped. Apply the same policy to equivalent desktop and automation actions. |
| X4 | URI protocol handler | Planned | Preview `ssh://`, `sftp://` and `telnet://` destinations before opening. Reject embedded passwords, commands and unsupported schemes. Never connect on receipt. |
| X5 | Built-in AI assistant | Planned | Choose a provider with a user-supplied API key or a local Ollama model. Preview selected, redacted terminal context before sending. Return suggested commands as editable drafts with no automatic execution. |
| X6 | Built-in MCP server | Scaffold | Offer coding agents selected redacted evidence first. Require explicit, expiring permissions for host tools. Never expose raw SSH private keys or passwords. An agent cannot approve its own request. |

The [CLI](../crates/tiphys-cli/src/main.rs) implements `providers`, `hosts`, `check-cmd`, `validator` and `redact`. The [MCP entry point](../crates/tiphys-mcp/src/main.rs) prints a scaffold manifest. The proposed `rmcp` server, API listener and AI providers are inactive.

### First session

1. **Import without connecting.** Show where each alias came from, which fields were inferred, and any unsupported directives or conflicting entries. Ask the operator to resolve ambiguity before using a profile for changes. An inferred `dev` tag alone cannot relax production safeguards.
2. **Preview the route.** Show the account, destination, jump hosts and identity labels in one row. Keep the active target visible in every split pane and in the paste review. Switching tabs never moves a pending operation.
3. **Pin one useful check.** After connecting, offer to save a read-only observation such as the expected port for a service. Explain what is retained and let the operator skip history for the session. No background collection starts from importing a host.
4. **Leave cleanly.** Before disconnecting, list active tunnels, pending cleanup, grants and armed recovery jobs. Mark which stop locally and which continue on the host. Reopening a workspace restores layout without replaying commands.

---

## Part 1. Security & Anti-Blunder

### 1. Pastejacking Shield & Prod Command Firewall

A red `PROD` badge alone does not stop muscle memory or malicious web clipboards. One accidental paste containing hidden ANSI escape codes, trailing newlines, or destructive commands (`rm -rf`, `DROP TABLE`, `reboot`, `docker system prune -a`, `curl | sh`) can destroy production data instantly.

- **User flow**
  1. Inspect clipboard pastes before forwarding. Inspect complete commands in the managed command composer, runbooks and broadcast. In a raw PTY, show **Paste protection only** because interactive keystrokes, shell expansion and TUI input can change the executed command.
  2. Remove dangerous controls from the draft and make tabs and line breaks visible. Keep multiline or auto-submit input in review even when the environment only requires a warning.
  3. Apply these rules to the reviewed draft. Always offer **Cancel**.
     - On `prod` hosts, hold both `caution` and `critical` findings for confirmation.
     - On `staging` and `dev` hosts, hold `critical` findings and display warnings for `caution`.
  4. Use hold-to-confirm for required confirmations. For `critical` commands on `prod`, require the exact host alias.
  5. Display a redacted preview beside the triggered rule tags (`hidden-control-chars`, `multiline-paste`, `destructive-command`, `pipe-to-shell`, `sensitive-command`) and highlight the affected lines.
- **Technical design**
  - Matching runs in Rust using `aho-corasick` (ASCII case-insensitive) alongside structural checks for control bytes and multiline paste buffers.
  - Rules remain configurable per environment tier in local encrypted settings with explicit review for changes to critical rules.
- **Safeguards and edge cases**
  - Forward only the approved, sanitized buffer after a finding.
  - Guard against obfuscated paste attacks such as `\x1b[201~` (early bracketed-paste breakout) and trailing `\r` / `\n` auto-submit.
  - Allow a session-scoped preference for routine warnings on confirmed `dev` hosts. Keep critical findings and multiline paste review in force.
- **Ownership** `crates/tiphys-core/src/safety/firewall.rs` | `src/features/guardrails/`
- **IPC** `check_command_safety(command, environment, isPaste) -> FirewallVerdict`.
- **Acceptance criteria**
  - Pasting `ls\x1b[201~\nwhoami` strips `\x1b` and raises `hidden-control-chars` + `multiline-paste`.
  - `DROP TABLE users;` on `prod` yields `risk = critical` and `requiresConfirmation = true`.
  - Benign commands such as `systemctl status nginx` pass with `risk = safe` and zero friction.

#### Review a paste like a diff

A copied troubleshooting recipe contains two diagnostic lines, a restart and a trailing return. Show **3 commands · 1 restart · prod-api-02**. Mark the final return with a visible symbol. Let the operator select the two diagnostics and choose **Review selection**. Reinspect the resulting buffer as a new draft. For a continued line, heredoc or uncertain boundary, keep the block together.

**Test the interruption.** Switch from `prod-api-02` to `dev-api` while review is open. Neither pane receives bytes. Returning to the original pane requires a valid session and the exact reviewed draft. Cancelling leaves the original shell input untouched.

### 2. Anti-Lockout Dead-Man's Switch

A subtle syntax or rule error in `/etc/ssh/sshd_config`, `ufw`, `iptables`, `nftables`, or `netplan` can cut off access and force emergency console recovery.

- **User flow**
  1. Editing or applying changes to protected connectivity paths automatically triggers a Dead-Man's Switch pre-flight banner.
  2. Before modifying the remote file, `tiphys` saves a local encrypted snapshot and stages a remote known-good backup with a countdown timer (default `60s`, user-adjustable `30s` to `300s`).
  3. After the user applies or reloads the service, a persistent countdown pill appears showing remaining seconds and a **Verify & Disarm** button.
  4. Open an **independent SSH connection** through the intended route with the expected account and host key. Keep the original session available.
  5. Only after the fresh probe authenticates cleanly does `tiphys` cancel the remote rollback timer. If the timer expires without verification, the remote rollback script restores the previous config and reloads the service automatically.
- **Technical design**
  - Protected path detection lives in `is_lockout_sensitive_path` (`/etc/ssh/sshd_config`, `/etc/ssh/sshd_config.d/`, `/etc/ufw/`, `/etc/iptables/`, `/etc/netplan/`, `/etc/nftables.conf`).
  - Use a host-managed job such as a transient systemd timer. Confirm the job ID, deadline, permissions and restore action before enabling a protected write. The remote job must survive the loss of the SSH session.
- **Safeguards and edge cases**
  - Establish a fresh TCP and SSH connection for verification. A surviving multiplexed session cannot prove new logins work.
  - When the host cannot arm recovery, keep **Apply with protection** disabled. Allow local draft export with secrets masked. Explain which prerequisite failed.
  - Clean up staged remote backup files once disarmed so stale configs do not linger.
- **Ownership** `crates/tiphys-core/src/safety/deadman.rs` | `crates/tiphys-sync/src/snapshot.rs` | `src/features/guardrails/`
- **Planned IPC** `arm_deadman_switch`, `verify_and_disarm_deadman`, `trigger_deadman_rollback`.
- **Acceptance criteria**
  - Protected paths activate the switch plan. Unrelated paths such as `/var/www/html/index.html` skip it.
  - If a fresh login fails and the timer expires, verify that rollback restores the exact prior config content.

#### Rehearse the lockout

Offer **Test recovery** before the first protected change. Schedule a harmless marker in a private temporary directory, close the scheduling channel and verify the marker through a new connection. Clean up the marker. Show exactly what this tested. The actual restore and service reload still require a separate preflight.

| Observation | Operator sees | Next step |
| :--- | :--- | :--- |
| New login succeeds and the host confirms cancellation | Verified | Remove the backup after cancellation is final. |
| Old tab works but a new login fails | Recovery armed | Leave the timer running. Keep the old tab open for diagnosis. |
| Probe succeeds near expiry but the cancel reply is lost | Outcome unknown | Reconcile the job ID, live revision and login result before declaring success. |
| Restored bytes match but the service fails to reload | Recovery incomplete | Show the failed step and the saved out-of-band recovery instructions. |

**Test the race.** Force expiry and disarm at the same instant. The host must serialize the two operations for that job. A late probe cannot undo a completed rollback or disarm another change.

### 3. Real-Time Secret Redaction (Streamer / Share-Screen Mode)

Engineers routinely leak API keys, JWTs, `.env` secrets, private keys, internal IPs, and passwords during Zoom/Google Meet screen shares, livestreams, and bug screenshots.

- **User flow**
  1. Single global shortcut (`Cmd/Ctrl+Shift+B`) or top-bar toggle switches Share-Screen Mode on or off across the terminal canvas, inline file editor, diff viewer, and logs.
  2. Matched secrets are visually masked (`[REDACTED]`) or blurred inline while preserving surrounding line structure and readability.
  3. Offer **Copy Redacted** and **Preview shared view**. Keep raw secret values out of clipboard actions, IPC responses, search results, logs and exports regardless of the visual toggle.
  4. Optional IPv4/IPv6 masking mode hides sensitive host addresses during public demos or bug reports.
- **Technical design**
  - Default rule set in `SecretRedactor` masks PEM private key blocks, JWTs, cloud/developer key prefixes (`AKIA...`, `ghp_...`/`gho_...`/`ghu_...`/`ghs_...`/`ghr_...`, `sk-...`), and sensitive `KEY=VALUE` / `KEY: VALUE` assignments (`password`, `passwd`, `secret`, `api_key`, `access_token`, `auth_token`).
  - Redaction pipeline is reused consistently by Share-Screen Mode, Command Memory indexing (#10), Cross-Server Drift Diff (#6), and Blackbox Incident Snapshots (#13).
- **Safeguards and edge cases**
  - Apply masking before sensitive output crosses the Rust boundary. Preserve remote content. Keep any required raw processing in bounded backend memory. Show a placeholder if a safe preview cannot be produced.
  - Avoid catastrophic regex backtracking (Rust's linear-time `regex` crate prevents ReDoS).
  - Support custom user regex patterns for internal token prefixes (stored locally encrypted).
- **Ownership** `crates/tiphys-core/src/safety/redaction.rs` | `src/features/terminal/` & `src/features/guardrails/`
- **IPC** `redact_secrets(text) -> RedactionResult`.
- **Acceptance criteria**
  - Known token formats, PEM blocks, JWTs, and `DATABASE_PASSWORD=...` are replaced with `[REDACTED]` and counted accurately.
  - Non-secret lines remain intact and readable.

#### Give the presenter an audience preview

A ten-minute demo may mention the same internal host in a tab title, a JSON log, a tunnel and a diff. Assign it one temporary label such as `host-B` everywhere in that presentation. Use distinct labels for other hosts. Keep credentials as `[REDACTED]`. Forget the label mapping when the presentation ends.

**Test the first frame.** Split a fixture token across two output chunks, then open search and copy the result. Hold incomplete sensitive spans until classified. Mask the whole pending field if the buffer limit is reached. The first frame, scrollback, tooltip, accessibility text and clipboard must all omit the fixture. Show a preview even when the detector finds zero matches.

### 4. Per-Host Key Isolation

When a developer manages keys across personal, employer, and client infrastructure, OpenSSH tries multiple agent keys in sequence, triggering `Too many authentication failures` and leaking public-key fingerprints to unrelated servers. Meanwhile, `REMOTE HOST IDENTIFICATION HAS CHANGED` warnings give zero context to distinguish a fresh VPS rebuild from a MITM attack.

- **User flow**
  1. Each host enforces a strict 1:1 `KeyBinding` (`identities_only = true`), offering only the single mapped identity file to that host.
  2. Host sidebar displays a key-isolation indicator showing whether a host has an explicit key bound or needs assignment.
  3. When a host key changes, compare SHA-256 fingerprints, algorithms and last trusted dates. Include an assessment (`Trusted`, `FirstSeen`, `LikelyRebuild`, `PotentialMitm`).
- **Technical design**
  - `KeyBinding` stores host alias, single identity file path, `identities_only` flag (true by default), and expected SHA-256 server fingerprint.
  - Connection handshake in `tiphys-ssh` disables opportunistic agent key enumeration unless explicitly opted in for a specific bastion host.
- **Safeguards and edge cases**
  - Block mismatches until the operator verifies the new fingerprint through an independent trusted source and explicitly updates the binding. A rebuild hint alone cannot authorize a new key.
  - Never send client key A to host B even if host A's key is loaded in the OS SSH agent.
- **Ownership** `crates/tiphys-core/src/host/key_isolation.rs` | `src/features/hosts/`
- **Planned IPC** `get_key_binding`, `set_key_binding`, `verify_host_fingerprint`.
- **Acceptance criteria**
  - Connecting to a host with multiple keys in the agent presents only the single bound key.
  - Changed fingerprints surface `PotentialMitm` by default and never silently overwrite trusted records.

#### Preview the identity at every hop

Before connecting, expand **Which key goes where?** to see `laptop -> bastion (work key) -> db-01 (database key)`. Separate the client's identity label from the server fingerprint. Show whether each value came from a profile, an imported directive or a previous trust decision. Keep agent forwarding off by default.

**Test an alias change.** Repoint `db-01` to a different endpoint or replace a jump host. Highlight the changed hop, pause dependent tunnels and invalidate pending approvals for that route. If the selected client key is unavailable, offer to repair the binding without trying unrelated identities.

---

## Part 2. Smarter Files & Configuration

### 5. Config Time Machine (Diff + Automatic Pre-Save Validation)

Editing live server configuration files over SFTP gives no revision history, no side-by-side comparison, and no syntax check before reloading services.

- **User flow**
  1. On save, compare the draft with the current remote file. Show additions, deletions and line numbers. Let the operator select an older snapshot for comparison.
  2. Identify the file type and validate a staged candidate. The registry suggests a validator family (`nginx -t`, `sshd -t`, `visudo -c`, `docker compose config --quiet` or local JSON/YAML parsing). The runner must explicitly target the candidate.
  3. Capture an encrypted local snapshot of the live revision before replacement. Link its `ConfigSnapshot` metadata and the newly written revision to the change ID. Offer reload only after a successful write and validation.
  4. Open **Rollback** to review a full revision or selected lines against the live file. Capture a new snapshot before applying the approved restore.
- **Technical design**
  - Diff generation powered by `similar` (`compute_line_diff`).
  - Validator mapping lives in `validator_for_path`.
  - Snapshot bodies will be encrypted locally with ChaCha20-Poly1305 behind the `SnapshotStore` trait, with keys derived via Argon2 and stored in the OS keyring.
- **Safeguards and edge cases**
  - Failed syntax validation blocks one-click service reload/restart buttons and highlights error output.
  - Remote writes use atomic temp-file upload plus rename where filesystem permissions allow.
- **Ownership** `crates/tiphys-core/src/safety/validator.rs`, `crates/tiphys-sync/src/{diff,snapshot}.rs` | `src/features/time-machine/`
- **IPC** `diff_config_text`, `get_config_validator`.
- **Acceptance criteria**
  - `/etc/nginx/sites-enabled/app.conf` resolves to `nginx -t`, `/etc/ssh/sshd_config` to `sshd -t`, `compose.yaml` to `docker compose config --quiet`.
  - Line diff counts match exact inserted and deleted lines.

#### Undo my change and keep theirs

Suppose you changed the upstream port at 02:05 and a teammate adjusted the timeout at 02:10. **Undo my change** compares the snapshot before your edit, the revision you wrote and the live file. Show each proposed reversal inline.

| Setting | Before your edit | After your edit | Live now | Proposed restore |
| :--- | :--- | :--- | :--- | :--- |
| Upstream port | `8080` | `8081` | `8081` | `8080` |
| Timeout | `30s` | `30s` | `45s` | `45s` |

If the live port is now `8082`, show a conflict with all three values. Require an explicit resolution. For the first release, restrict this to unambiguous text hunks. Keep masked or overlapping hunks out of automatic selection.

**Test a concurrent write.** Validate the candidate in its effective include tree. If only the live file was checked, label the candidate **Unverified**. Recheck the live revision, path and metadata immediately before replacement. If they changed, reopen the diff. When exclusive replacement cannot be guaranteed, disclose the race and disable unattended writes. Apply the same protection to rollback, including #2 for connectivity files.

### 6. Cross-Server Drift Diff

Debugging "works in staging, breaks in prod" or divergence between cluster nodes (`node-1` vs `node-2`) wastes time jumping across windows and running repetitive commands.

- **User flow**
  1. Select two hosts (`left` reference, `right` target) and pick one or more of these categories.
     - Config directories (for example `/etc/nginx`)
     - Environment variables (automatically redacted)
     - Open TCP/UDP listening ports
     - Runtime versions (Node, Rust, Python, Docker, nginx, kernel)
     - Active `systemd` / OpenRC services
  2. Show **Only on Left**, **Only on Right**, **Changed**, **Identical** or **Unknown** for each item. Open a line diff with `compute_line_diff` where both sides have comparable text.
  3. Optionally add more peers and the last healthy snapshot. Keep the target fixed as the operator changes references.
- **Technical design**
  - `tiphys-ssh::drift` collects normalized `DriftSnapshot` maps per host using read-only commands executed concurrently over Tokio.
  - Environment entries pass through `SecretRedactor` before leaving the host collector boundary.
- **Safeguards and edge cases**
  - Zero raw secret values appear in drift comparison payloads, exports, or UI state.
  - Use read-only collection on both hosts.
- **Ownership** `crates/tiphys-ssh/src/drift.rs`, `crates/tiphys-sync/src/diff.rs` | `src/features/drift/`
- **Planned IPC** `collect_drift_comparison`.
- **Acceptance criteria**
  - Comparing two `DriftSnapshot` structures isolates missing keys and differing values deterministically with secrets redacted.

#### Find the smallest difference that fits the symptom

Select a failing host, one or more working peers and a last healthy snapshot. Choose **Explain differences** to group rows using two questions. Did this change on the failing host? Does it differ from every selected healthy peer?

| Changed since healthy? | Different from peers? | Example | Default position |
| :--- | :--- | :--- | :--- |
| Yes | Yes | Upstream moved to `8081` on one node | Inspect first |
| Yes | No | Runtime upgraded across the fleet | Shared change |
| No | Yes | Unique per-host log path | Existing difference |
| No | No | Same timeout everywhere since the last check | Unchanged, collapsed |
| Unknown on either axis | | Baseline missing or access denied | Needs evidence |

Show the peer count, timestamps and source lines behind each group. Let the operator mark an expected difference for one resource and environment with a reason and expiry. Keep it visible in the full diff. Never auto-copy the majority value.

**Test a blind spot.** Label two masked passwords **Values hidden**, even when both render identically. A permission error produces **Unknown** instead of a deletion. A port present in the config with no observed listener can open a read-only Lens recheck (#9).

### 7. Ephemeral Scratchpad / Pipe Antar-Server

Quickly moving a certificate, JSON payload, long snippet, or small helper file from local machine to a remote server (or between two remote tabs) litters `/home` and `/tmp` with forgotten artifacts containing sensitive data.

- **User flow**
  1. Open Scratchpad drawer or press a send shortcut from any selection/file.
  2. Choose where to send the payload.
     - Use **Stdin Pipe** to stream to a reviewed consumer without creating a tiphys staging file. The consumer may still persist data.
     - Use **Ephemeral Temp File** to stage at `/tmp/tiphys-<id>` with restricted permissions (`0600`).
  3. Supports **host-to-host relay** directly between two open remote sessions without saving an unencrypted copy locally.
  4. Show active files in a session badge. Attempt deletion after use or on session close and track unconfirmed cleanup.
- **Technical design**
  - `ScratchpadTransfer` tracks source (`None` for local, `Some(alias)` for remote), destination host, `ScratchpadTarget`, and `delete_on_close` flag.
  - Cleanup registry runs on graceful disconnect and reconciles leftovers on reconnect.
- **Safeguards and edge cases**
  - Temp files are created with restrictive mode `0600` using unpredictable IDs (no predictable symlink targets).
  - Relay buffers stay in memory and are cleared via `zeroize` once flushed.
- **Ownership** `crates/tiphys-ssh/src/scratchpad.rs` | `src/features/files/`
- **Planned IPC** `send_scratchpad`, `list_ephemeral_artifacts`, `cleanup_scratchpad`.
- **Acceptance criteria**
  - On clean close, each `delete_on_close` artifact has either confirmed deletion or a visible cleanup warning.

#### Send a sample instead of the whole file

An engineer needs to reproduce a parsing error in staging. Select a failing JSON event on production, choose **Send sample**, and preview the field names, types and destination. Default to a synthetic sample with the same nesting and value types. Allow reviewed fields to retain their values individually. Mark fields that were substituted so the recipient can judge whether the sample still reproduces the bug.

**Test an interrupted relay.** Disconnect after half the bytes arrive. Report the transfer as incomplete and show any pending cleanup. Never replay a partially consumed stdin stream automatically. On reconnect, verify host identity, artifact ownership and file identity before deletion. A replacement file at the same path must survive.

---

## Part 3. Terminal & Multi-Host Execution

### 8. Canary Broadcast (Rollout Bertahap)

Classic simultaneous broadcast typing sends one typo or unexpected flag to every server at the same time.

- **User flow**
  1. Select a target group and designate one representative host in that environment as the **canary**.
  2. Check the command against the Prod Command Firewall (#1) for each target.
  3. Execute on the canary alone. Display the exit code, duration, redacted output and health check results.
  4. Wait for the operator to choose **Promote next batch** or **Abort**.
  5. Run remaining hosts in bounded batches and compare their results with the canary. A non-zero exit or failed required check halts new dispatches (`Halted`).
- **Technical design**
  - State machine modeled explicitly in `BroadcastStage` (`Draft`, `CanaryRunning`, `AwaitingPromotion`, `Promoting`, `Halted`, `Completed`).
  - `CanaryRollout` records every `HostOutcome` (`host_alias`, `exit_code`, `output_preview`).
- **Safeguards and edge cases**
  - Require exit code `0`, all required checks and explicit approval before promotion. Single-host runs have no promotion step.
  - Always redact output previews. Share-Screen Mode adds the presentation aliases from #3.
- **Ownership** `crates/tiphys-ssh/src/broadcast.rs` | `src/features/broadcast/`
- **Planned IPC** `start_canary_rollout`, `promote_canary_rollout`, `abort_canary_rollout`.
- **Acceptance criteria**
  - Non-zero canary exit code blocks promotion.
  - Non-zero exit code on a target host during promotion stops subsequent unstarted hosts.

#### Stop a rollout even after exit zero

Before starting, ask **What must still work?** Pick a pinned read-only check, define its expected result and preview the exact target order. For example, reload a web service on one host, require three HTTP 200 responses five seconds apart within 30 seconds, then offer batches of two. Probe the canary directly with the correct virtual host so a healthy peer cannot answer for it.

| Result | Decision |
| :--- | :--- |
| Exit 0, responses `200 / 502 / 200` | Halt. Offer the failed response, a comparison with a healthy peer and a recovery draft. |
| Exit 0, three passes, unchanged target list | Enable explicit promotion. List the exact hosts in the next batch. |
| Exit 0, check timed out or target identity changed | Block promotion. Refresh the evidence or rebuild the plan. |
| Operator aborts with two hosts in flight | Stop dispatch. Reconcile both outcomes separately and keep untouched hosts visible. |

**Test an unrepresentative canary.** If a target group contains two runtime versions, partition the plan by version and require a canary per group. A successful staging rehearsal cannot authorize production. Reopening a halted plan must never repeat a completed command by default.

### 9. Smart Output Lens

Scanning dense text walls from `docker ps`, `ss -tulpn`, `systemctl status`, `df -h`, `ps aux`, or JSON logs slows down debugging and hides direct actions.

- **User flow**
  1. After a supported command finishes, a subtle non-intrusive pill appears above/beside the block (for example `Ports & tunnels`, `Containers table`, `JSON inspector`).
  2. Clicking opens an interactive table/card overlay with instant filtering, sorting, and copy actions.
  3. Offer relevant actions for each row.
     - Clicking port `5432` in `ss -tulpn` opens a quick-create Local SSH Tunnel (`-L 5432:127.0.0.1:5432`).
     - Clicking a container row in `docker ps` offers quick `logs`, `inspect`, or `restart` (guarded by the firewall on `prod`).
     - Clicking a JSON log line expands nested keys cleanly with secret redaction support.
- **Technical design**
  - Command and sample-output detection lives in `tiphys-core::lens::detect_output_lens` using fast prefix matching and single-line JSON probing.
  - Dedicated structured parsers normalize each table schema inside `tiphys-core/src/lens/` as implementation progresses.
- **Safeguards and edge cases**
  - Keep the overlay optional. Preserve the original redacted text view and scroll position.
  - Keep unparseable lines as redacted text and show how many rows were skipped.
- **Ownership** `crates/tiphys-core/src/lens/detector.rs` | `src/features/terminal/`
- **IPC** `detect_lens(command, sampleOutput) -> Option<OutputLensMatch>`.
- **Acceptance criteria**
  - `ss -tulpn`, `docker ps`, `systemctl status`, `df -h`, `ps aux`, and JSON-line outputs are matched cleanly.
  - Plain freeform text returns `None` with zero UI clutter.

#### Pin a question to a terminal row

Select a row from `ss -tulpn` and choose **Watch this result**. Turn the selection into a human-readable check such as "Is the checkout process listening on loopback port 8080?" Preview the fields used for matching. Ignore row order and changing PIDs. If process ownership is hidden, report that only the socket was verified.

Offer **Compare after next change** for one manual recheck, or attach it to a canary (#8). Save the definition separately from the observation so a future parser change can be identified. Do not start a polling loop.

**Test stale output.** Reuse a container name with a new container ID while the Lens is open. Refresh identity before offering a restart. A mismatch invalidates the action. Treat all parsed values as data and allow only predefined operations with validated arguments.

### 10. Context-Aware Command Memory Graph

Standard `Ctrl+R` history is a flat list stripped of host, directory, exit code, and timing context, making it useless for answering "what actually fixed nginx on this server last month?"

- **User flow**
  1. For sessions with history enabled, record completed, eligible commands with `host_alias`, `cwd`, redacted `command`, `exit_code`, `duration_ms`, and `executed_at`.
  2. Search supports structured filters (`host:prod-api`, `exit:0`, `cwd:/etc/nginx`, `failed`, date range) and visually badges past successes vs failures.
  3. Promote selected steps to a **Runbook**. Define typed inputs such as `{{service}}` from a list of allowed units and `{{lines}}` as a bounded integer. Preview the resulting steps before saving.
  4. Validate parameters as arguments, keep placeholders out of shell syntax and route each rendered step through the Prod Command Firewall (#1).
- **Technical design**
  - `CommandRecord` and `extract_runbook_params` live in `tiphys-core/src/memory/entry.rs`.
  - Persisted locally inside the encrypted SQLite vault (SQLCipher) with FTS search.
- **Safeguards and edge cases**
  - Exclude credential prompts, private sessions and commands with uncertain sensitive fields. Apply `SecretRedactor` before indexing. Never substitute masked fragments back into a command. Deleting history also removes search entries and detaches references.
- **Ownership** `crates/tiphys-core/src/memory/entry.rs` | `src/features/memory/`
- **Planned IPC** `search_command_memory`, `save_runbook`, `render_runbook`.
- **Acceptance criteria**
  - `extract_runbook_params` deduplicates placeholders while preserving declaration order.
  - Failed (`exit_code != 0`) and succeeded (`exit_code == 0`) runs remain clearly distinguishable.

#### Search by recovery, then save the investigation

Search `service:checkout symptom:502 recovered:true`. Group related observations by explicit change ID. Show the failing check, attempted fixes, first passing repeat of the same check and any later regression. Let the operator add a note explaining why a step mattered. A shared timestamp alone cannot establish that a command caused recovery.

**Save investigation** turns that history into a branching runbook. For example, check the listener first. If it is absent, inspect service status. If it is present, compare the upstream config. If the result is unknown, stop and ask for evidence. Save proposed writes separately with a per-run approval.

**Test the ranking.** A restart with exit 0 followed by another 502 stays under **Tried**. A later edit followed by a matching 200 appears under **Recovery observed**. Running the saved diagnostic steps on another host must never replay either write.

---

## Part 4. Network, Debugging & Team Collaboration

### 11. Live Jump-Host Topology & Fault Pinpoint

Multi-hop SSH chains (`Laptop -> VPN/Bastion -> Jump2 -> DB`) collapse every failure into a single `Connection timed out`, forcing manual step-by-step troubleshooting.

- **User flow**
  1. Automatically reads `ProxyJump` chains from host profiles and renders an interactive horizontal hop graph.
  2. Each hop displays status (`Healthy`, `Degraded`, `Unreachable`) and live round-trip latency in milliseconds.
  3. When a connection stalls, mark the first failed stage and leave untested downstream hops unknown. Offer the last successful route for comparison.
- **Technical design**
  - `TopologyGraph`, `HopNode`, `HopStatus`, and `pinpoint_failed_hop` live in `tiphys-ssh/src/topology.rs`.
  - Sequential hop probes reuse existing SSH transport setup and respect per-host key isolation (#4).
- **Safeguards and edge cases**
  - Keep connectivity probes read-only. Leave routes and firewall rules untouched.
- **Ownership** `crates/tiphys-ssh/src/topology.rs` | `src/features/topology/`
- **Planned IPC** `probe_host_topology`.
- **Acceptance criteria**
  - `pinpoint_failed_hop` accurately returns the earliest `Unreachable` node in the hop chain.

#### Explain a dozen disconnects once

If twelve tabs lose the same bastion, collapse duplicate alerts into one route incident. Show which sessions, tunnels, grants and outstanding recovery timers depend on it. Keep independent routes usable. An armed remote timer can continue while its status is unreachable.

| Last observation | Display | Available action |
| :--- | :--- | :--- |
| Bastion login succeeds, next connection times out | Path from bastion to jump host failed | Recheck that segment on request |
| Transport responds, fingerprint differs | Trust check blocked | Open identity review (#4) |
| Jump login fails, database never probed | Database status unknown | Review the jump account |

**Test recovery.** Restore the bastion. Offer one route recheck and a list of affected tabs. Reopening tabs requires fresh identity checks. Expired grants, old writes and stopped forwards stay closed.

### 12. One-Click Time-Boxed Tunnel Presets

Manually running multiple `ssh -L` commands per project leads to forgotten open ports, port collisions, and copy-paste mistakes.

- **User flow**
  1. Bundle related tunnels (for example Postgres + Redis + internal dashboard) into a named `TunnelPreset` launched with one click.
  2. On a local bind conflict, suggest an alternate port and ask before changing the endpoint.
  3. Supports optional TTL auto-expiry (for example `2h`) with automatic teardown and countdown badge.
  4. Displays live bytes in/out throughput per active forward and a quick kill switch per tunnel or whole preset.
- **Technical design**
  - `TunnelSpec`, `TunnelMode` (`Local`, `Remote`, `Dynamic`), and `TunnelPreset` live in `tiphys-ssh/src/tunnel.rs`.
  - Managed asynchronously by `tokio` tasks inside `tiphys-ssh`, releasing bound sockets cleanly on TTL expiry or app exit.
- **Safeguards and edge cases**
  - Bind local forwards to loopback (`127.0.0.1`) by default. Require explicit confirmation before exposing a listener on `0.0.0.0`.
- **Ownership** `crates/tiphys-ssh/src/tunnel.rs` | `src/features/tunnels/`
- **Planned IPC** `start_tunnel_preset`, `stop_tunnel_preset`, `list_active_tunnels`.
- **Acceptance criteria**
  - Expired forwards close their listeners and existing streams. Remove a preset from active state once all its forwards have stopped.

#### Show exactly where this connection goes

From a database row in Lens, preview `127.0.0.1:15432 -> bastion-sg -> db.internal:5432` with **Visible on this computer**, the destination account and remaining lifetime. Copy a connection string with no credentials only after binding succeeds. Distinguish **Listening locally** from **Destination verified**. Offer an explicit connectivity test.

**Test partial startup.** A three-forward preset opens Postgres and Redis but fails to bind the dashboard. Close only the two forwards created in this attempt and show the conflict. An existing unrelated tunnel must survive. On wake from sleep, check the original expiry before accepting traffic or reconnecting.

### 13. Blackbox Incident Snapshot (Auto-Redacted)

When a server spikes CPU or goes slow, responders scramble to run eight separate commands and frequently leak tokens or passwords when pasting logs into Slack, tickets, or AI tools.

- **User flow**
  1. Select **Capture Incident Snapshot** to collect a bounded set of diagnostics concurrently, including `uptime`, `free -h`, `df -h`, `ss -tulpn`, recent `dmesg`, top CPU/memory processes, failed `systemd` units, and recent journal/app log tail.
  2. Run each section through `SecretRedactor` and count rule matches. Include titles, command descriptions and host labels in the export review.
  3. Exports a clean, portable Markdown or JSON bundle ready to drop into post-mortem docs or share with teammates/AI agents.
- **Technical design**
  - `IncidentBundle::build_redacted` lives in `tiphys-core/src/incident/bundle.rs` and composes directly with `SecretRedactor`.
- **Safeguards and edge cases**
  - Strictly read-only diagnostic commands only.
  - Export only reviewed, redacted sections. Exclude raw captures and credentials. Show excluded or unavailable sections in a manifest.
- **Ownership** `crates/tiphys-core/src/incident/bundle.rs` | `src/features/incidents/`
- **Planned IPC** `capture_incident_bundle`, `export_incident_bundle`.
- **Acceptance criteria**
  - Known secret fixtures in diagnostic output are replaced with `[REDACTED]` and reflected in `redaction_count`.

#### Hand off a timeline with evidence

Offer **What changed during this incident?** Compare two captures or attach previously pinned observations. Every statement in the handoff links to a numbered, redacted excerpt inside the bundle so a teammate can verify it offline. Separate operator notes from measured facts. Never invent observations for the period before capture.

> **Observed** Node C returned 502 at 02:14 UTC [1].
>
> **Changed** One upstream port on node C, `8081` to `8080` [2].
>
> **Verified** Three direct checks returned 200 [3].
>
> **Still open** The public route has not been checked. Kernel logs were unavailable.

Offer **Team** and **External** previews. External starts with aliases, timings, selected metrics and the smallest relevant diff. Logs and command text require explicit inclusion. Rebuild references after removing sections.

**Test a partial capture.** Set a per-section timeout and byte budget. Mark a timed-out journal, truncated process list and denied kernel log separately. Exporting only [1] and [3] must remove the omitted diff from the summary, excerpts and metadata.

### 14. Passive Drift & Expiry Radar (Zero-Agent)

Silent outages from expired TLS certificates, full disks, exhausted inodes, or pending kernel reboots hit teams that do not run dedicated monitoring agents on every box.

- **User flow**
  1. Installs **zero** daemons or agents on remote servers.
  2. On a user-initiated, authenticated SSH session, run the enabled read-only checks for that host.
     - TLS certificate expiry (`< 14 days` warning, `< 3 days` critical)
     - Disk and inode usage (`> 85%` warning, `> 95%` critical)
     - Pending reboot flag (`/var/run/reboot-required`)
  3. Collects findings inside a quiet inbox grouped by host and severity (`Info`, `Warning`, `Critical`) with snooze/acknowledge controls.
- **Technical design**
  - Signal types live in `tiphys-core/src/radar/checks.rs` (`RadarKind`, `RadarSeverity`, `RadarFinding`).
- **Safeguards and edge cases**
  - Stop all background probes when the last user session disconnects.
  - Opt-out available per host and globally.
- **Ownership** `crates/tiphys-core/src/radar/checks.rs` | `src/features/radar/`
- **Planned IPC** `list_radar_findings`, `dismiss_radar_finding`.
- **Acceptance criteria**
  - Disconnected hosts generate zero Radar traffic.

#### Ask whether the next maintenance window is too late

Let an operator set the next maintenance window for a group. If a certificate was observed to expire on Friday and maintenance starts Monday, surface **Expires 3 days before maintenance** even if the absolute warning threshold has not been reached. Show the certificate name, observed expiry, timezone and age of the reading. A stale finding can prompt a recheck on the next login.

For storage, show comparable observations such as `72% -> 81% -> 89%` with the actual sample dates. Reset the series when the volume or capacity changes. Avoid predicting a precise failure time from irregular logins.

**Test a quiet inbox.** Open five tabs to one host inside the collection cooldown. Run one set of probes. Merge repeat findings by host, resource and check. A rise from warning to critical breaks snooze. A disconnected host stays marked **Last seen**, even as calendar deadlines approach.

### 15. Ephemeral "Borrow My Access" (Read-Only TTL Sharing)

Sharing access with a teammate or contractor just to inspect logs for 30 minutes often ends up with permanent SSH keys added to `authorized_keys` and forgotten forever.

- **User flow**
  1. Start with a redacted snapshot (#13). If the teammate needs fresher data, choose **Allow live refresh** for one named recipient, verified host, resource and duration (for example `30m`). Preview the guest's exact view.
  2. The guest can refresh approved observations such as the last 50 redacted lines for one service. The owner's broker resolves a typed request to a fixed diagnostic and enforces scope, limits and expiry on every refresh. Guest actions never open a shell.
  3. When TTL expires (or owner hits **Revoke Now**), the temporary session terminates immediately and the grant becomes invalid.
- **Technical design**
  - `SharePolicy` and `is_command_allowed_readonly` live in `tiphys-core/src/sharing/policy.rs`.
  - The existing `is_command_allowed_readonly` checks prefixes and rejects some shell syntax. Treat it as a screening helper only. Extend `SharePolicy` with recipient binding, resource scope, operation, output budget and revocation state before enabling any relay.
  - Use a single-use invitation to establish one authenticated session. Consume it atomically. Disconnecting the owner ends the live grant. Reconnecting requires fresh authorization.
- **Safeguards and edge cases**
  - Raw SSH private keys, passphrases, and account passwords NEVER leave the owner's machine or enter the grant token.
  - Audit the recipient reference, resource, time, operation, decision and byte count locally. Exclude invitation material, command text and output.
  - Transport layer for remote guest relay requires end-to-end encryption and explicit opt-in (disabled by default until configured).
- **Ownership** `crates/tiphys-core/src/sharing/policy.rs` | `src/features/sharing/`
- **IPC** `check_readonly_command(command) -> bool`.
- **Acceptance criteria**
  - The current local helper accepts `journalctl -u nginx -n 50`. A live guest can request only the corresponding scoped observation after authorization.
  - `cat /etc/passwd; rm -rf /`, `systemctl restart nginx`, and `tail -f app.log > /tmp/out` are all rejected.

#### Share a live answer

A contractor asks, "Are checkout requests still failing after the deploy?" Offer the narrowest answer first. Share an existing redacted error count. If needed, let the recipient refresh that count for 30 minutes. Preview each increase in scope before issuing a separate grant.

| Requested capability | Guest receives | Stays private |
| :--- | :--- | :--- |
| Snapshot | Selected evidence at capture time | Live host access |
| Refresh error count | Timestamp, sample window and count for checkout | Individual log lines and other services |
| Inspect recent errors | Up to 50 reviewed, redacted lines for the approved unit | Arbitrary paths, shell, tunnels and file transfer |

**Test revocation during streaming.** Revoke while a response is buffered. Stop the stream, discard pending output and reject refreshes from both the original and a second client. Explain that previously delivered material cannot be recalled. A request for a different unit must be denied even before expiry.

---

## Suggested delivery order

These milestones cover the signature workflows. Track the remaining platform items separately, including other transports, mobile clients, enterprise identity and extensions.

**Platform prerequisites.** Start offline with H1, H2, A1 and P1. Before live diagnosis, connect H4 to the first SSH adapter in H6, then add T2, T5 and T8. Build F1 and F4 before remote saves in F7. Require the A6 broker before exposing external tools in X3, X5 or X6.

Start with a demo that can fail in front of the team. Use local fixtures for three web nodes, one changed port, a later unrelated edit and a successful reload followed by HTTP 502. Give the operator one goal, to restore checkout on the failing node without touching either healthy peer. Keep simulated actions visibly labeled.

| Milestone | Smallest usable result | What earns the next step |
| :--- | :--- | :--- |
| 1. Offline investigation (#1, #3, #5, #6, #9, #10, #13) | Load fixtures, pin the failing check, find the one-line difference, review a proposed reversal and export a handoff. | A new user can explain why the port matters and which evidence is missing. No network or credentials required. |
| 2. Live read-only diagnosis (#4, #6, #9, #11, #14) | Connect through a verified route, capture comparable checks on two hosts and keep redacted observations locally. | A denied probe, changed identity and broken hop each produce a distinct result. Reopening the app preserves observation times. |
| 3. Recoverable changes (#1, #2, #5, #8, #10) | Add encrypted revision storage, staged validation, selective restore and one-host verification before enabling batches. | On disposable hosts, exercise concurrent edits, a lost client, failed health checks and rollback. No unapproved host receives a write. |
| 4. Temporary resources and collaboration (#7, #12, #13, #15) | Track artifacts and forward lifetimes. Ship offline handoff before live sharing. | Demonstrate cleanup after interruption, bounded access, revocation during delivery and rejection of out-of-scope requests. |

### How to judge the prototype

Run the same exercise with two variations. In the first, the upstream port is wrong. In the second, the port is correct but the service has stopped. This catches a prototype that always recommends the same fix.

- **Diagnosis.** Measure time to the first correct explanation supported by two observations. Count healthy hosts selected for a write.
- **Recovery.** Check that the unrelated edit survives and that the operator notices a failed health check after exit 0. Repeat with the last observation unavailable.
- **Handoff.** Give the exported bundle to someone who did not see the session. Can they identify the affected node, the exact change, the verification result and the remaining unknown without asking for SSH access?

Keep timings and notes local to the exercise. Treat any leaked fixture secret, unapproved write or false recovery claim as a failed run.
