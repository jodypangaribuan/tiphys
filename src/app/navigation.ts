import {
  SquareTerminal,
  FolderClosed,
  Activity,
  Network,
  Workflow,
  ShieldCheck,
  Blocks,
  Settings2,
  type LucideIcon,
} from 'lucide-react';
import type { NavSectionId } from '@/shared/types';

export const areas = [
  ['Hosts', SquareTerminal],
  ['Files', FolderClosed],
  ['Monitoring', Activity],
  ['Network', Network],
  ['Operations', Workflow],
  ['Security', ShieldCheck],
  ['Automation', Blocks],
  ['Settings', Settings2],
] as const satisfies readonly (readonly [string, LucideIcon])[];
export type Area = (typeof areas)[number][0];

// The search index doubles as the navigation model. IDs correspond to docs/FEATURES.md.
export const pages = {
  terminal: [
    'Hosts',
    'Terminal',
    'split panes broadcast output highlighting timestamps commands',
    'T1 T2 T3 T6 T7 T8 T11 #9',
  ],
  inventory: [
    'Hosts',
    'Host inventory',
    'folders groups tags workspace OpenSSH import ~/.ssh/config Include ProxyJump',
    'H1 H2',
  ],
  connections: [
    'Hosts',
    'Connection types',
    'providers SSH SCP SFTP FTP Telnet Serial RDP VNC WebDAV SMB Mosh Docker Compose Kubernetes Proxmox WSL',
    'H6 H7',
  ],
  discovery: [
    'Hosts',
    'Import & discover',
    'infrastructure sources cloud provisioning auto-sync dynamic hosts scaling',
    'H8',
  ],
  files: [
    'Files',
    'File browser',
    'dual pane local remote SFTP shell drag drop upload download chmod move rename delete search',
    'F1 F2 F6 F9',
  ],
  editor: [
    'Files',
    'Editor & preview',
    'syntax highlighting image PDF Markdown audio video inline save',
    'F7 F8',
  ],
  transfers: [
    'Files',
    'Transfer queue',
    'server to server background pause resume cancel atomic upload download',
    'F3 F4 F5',
  ],
  'time-machine': ['Files', 'Time Machine', 'config diff revision rollback validation', 'F7 #5'],
  drift: ['Files', 'Drift diff', 'cross-server compare staging production', 'F7 #6'],
  scratchpad: ['Files', 'Scratchpad', 'pipe stdin temporary files between servers', 'F5 #7'],
  monitoring: ['Monitoring', 'Host metrics', 'CPU RAM disk network uptime online offline', 'N3'],
  services: [
    'Monitoring',
    'Services & processes',
    'systemd OpenRC containers process manager',
    'N4',
  ],
  radar: [
    'Monitoring',
    'Expiry radar',
    'passive drift SSL certificate alerts inode reboot',
    'N3 #14',
  ],
  incidents: [
    'Monitoring',
    'Incident snapshot',
    'blackbox logs redacted post-mortem bundle',
    'N3 #13',
  ],
  web: ['Monitoring', 'Web widgets', 'inline dashboard browser', 'N5'],
  topology: [
    'Network',
    'Route topology',
    'jump host multi-hop chaining latency bastion SSH',
    'H5 #11',
  ],
  tunnels: [
    'Network',
    'Tunnels',
    'port forwarding local remote dynamic SOCKS presets TTL',
    'N1 #12',
  ],
  broadcast: [
    'Operations',
    'Canary broadcast',
    'rollout staged command multi-host promote',
    'T3 #8',
  ],
  memory: [
    'Operations',
    'Command memory',
    'graph history runbooks directory duration exit',
    'N2 #10',
  ],
  snippets: ['Operations', 'Snippets', 'runner runbooks command templates', 'N2'],
  recordings: ['Operations', 'Recordings', 'session playback replay', 'T10'],
  lens: ['Operations', 'Output lens', 'smart output docker table filter port', 'T6 #9'],
  guardrails: [
    'Security',
    'Guardrails',
    'pastejacking shield prod command firewall secret redaction streamer share screen',
    'A6 #1 #3',
  ],
  recovery: [
    'Security',
    'Anti-lockout',
    'dead-man switch countdown rollback sshd_config verification',
    'F7 #2',
  ],
  vault: [
    'Security',
    'Vault & keys',
    'key isolation host fingerprint backup JSON passphrase restore credentials agent smartcard FIDO2 Ed25519 RSA password AES encrypted SQLite',
    'H3 H4 A1 #4',
  ],
  sharing: ['Security', 'Borrow access', 'ephemeral read-only TTL share access', 'A6 #15'],
  team: [
    'Security',
    'Team & identity',
    'roles RBAC organization sharing enterprise SSO OIDC LDAP',
    'A4 A5',
  ],
  permissions: ['Security', 'Permissions', 'scoped grants access external MCP', 'A6'],
  assistant: [
    'Automation',
    'AI assistant',
    'Ollama BYO API key terminal context local model',
    'X5',
  ],
  automation: [
    'Automation',
    'Developer tools',
    'CLI REST API bridge URI handler SSH SFTP Telnet MCP server agents',
    'X3 X4 X6',
  ],
  plugins: [
    'Automation',
    'Extensions',
    'plugins sandbox declarative configuration Lua config as code',
    'X1 X2',
  ],
  settings: [
    'Settings',
    'Appearance & input',
    'themes navy font keybinding layout mobile extra keys shortcuts',
    'T11 T12',
  ],
  sessions: [
    'Settings',
    'Session defaults',
    'persistent durable keepalive tmux zellij screen TUI terminfo auto-push shell integration alerts triggers external terminal launcher GPU',
    'T1 T4 T5 T6 T7 T9 N6',
  ],
  sync: [
    'Settings',
    'Sync & storage',
    'offline standalone self hosted Docker server Git GitHub Gitea Gist Syncthing Dropbox OneDrive Google Drive SMB',
    'P1 P2 P3',
  ],
  platform: [
    'Settings',
    'Device & updates',
    'Face ID Touch ID fingerprint biometric PIN lock TOTP WebAuthn passkeys auto updater macOS Windows Linux Web iOS Android',
    'A2 A3 P4 P5',
  ],
} as const satisfies Record<NavSectionId, readonly [Area, string, string, string]>;

export const ids = Object.keys(pages) as NavSectionId[];
export const modifier = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
