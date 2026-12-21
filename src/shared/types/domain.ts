export type Environment = 'prod' | 'staging' | 'dev';

export interface HostProfile {
  alias: string;
  hostname: string;
  user: string | null;
  port: number;
  identityFile: string | null;
  proxyJump: string | null;
  environment: Environment;
  source: string;
}

export type CommandRisk = 'safe' | 'caution' | 'critical';

export interface Finding {
  rule: string;
  message: string;
  risk: CommandRisk;
}

export interface FirewallVerdict {
  risk: CommandRisk;
  requiresConfirmation: boolean;
  findings: Finding[];
  sanitized: string;
}

export interface RedactionResult {
  output: string;
  redactionCount: number;
}

export interface ValidatorSpec {
  kind: string;
  command: string;
  description: string;
}

export interface OutputLensMatch {
  kind: string;
  label: string;
}

export type DiffTag = 'equal' | 'delete' | 'insert';

export interface DiffLine {
  tag: DiffTag;
  content: string;
  oldIndex: number | null;
  newIndex: number | null;
}

export interface LineDiff {
  additions: number;
  deletions: number;
  lines: DiffLine[];
}

/** Public provider metadata, with no target or authentication information. */
export interface ConnectionProvider {
  id: string;
  label: string;
  group: 'terminal' | 'files' | 'desktop' | 'integration';
  status: 'importOnly' | 'planned';
}

export type NavSectionId =
  | 'terminal'
  | 'inventory'
  | 'connections'
  | 'discovery'
  | 'files'
  | 'editor'
  | 'transfers'
  | 'time-machine'
  | 'drift'
  | 'scratchpad'
  | 'monitoring'
  | 'services'
  | 'radar'
  | 'incidents'
  | 'web'
  | 'topology'
  | 'tunnels'
  | 'broadcast'
  | 'memory'
  | 'snippets'
  | 'recordings'
  | 'lens'
  | 'guardrails'
  | 'recovery'
  | 'sharing'
  | 'vault'
  | 'team'
  | 'permissions'
  | 'assistant'
  | 'automation'
  | 'plugins'
  | 'settings'
  | 'sessions'
  | 'sync'
  | 'platform';

export type HostProtocol =
  | 'ssh'
  | 'mosh'
  | 'sftp'
  | 'scp'
  | 'serial'
  | 'telnet'
  | 'ftp'
  | 'webdav'
  | 'smb'
  | 'rdp'
  | 'vnc';

export type HostAuthMethod =
  | 'key'
  | 'certificate'
  | 'fido2'
  | 'agent'
  | 'password'
  | 'interactive'
  | 'none';

export type HostKeyPolicy = 'strict' | 'tofu' | 'ask';
export type HostProxyKind = 'none' | 'jump' | 'socks5' | 'http' | 'command';
export type HostMultiplexer = 'auto' | 'tmux' | 'zellij' | 'screen' | 'none';
export type HostFirewallOverride = 'inherit' | 'strict' | 'warn' | 'open';

export interface HostEnvVar {
  key: string;
  value: string;
}

export interface PreviewHost {
  id: string;
  alias: string;
  address: string;
  group: string;
  user: string;
  latency: number;
  port?: number;
  protocol?: HostProtocol;
  folder?: string;
  tags?: string[];
  notes?: string;
  authMethod?: HostAuthMethod;
  /** Non-secret label or path reference (never a raw password or private key). */
  identityRef?: string;
  /** Strict 1:1 key isolation (#4). Defaults to true for SSH key auth. */
  keyIsolation?: boolean;
  /** Hardware touch requirement for FIDO2 keys. */
  fido2Touch?: 'on-connect' | 'always';
  /** SSH agent forwarding (H4). Defaults to false. */
  agentForwarding?: boolean;
  hostKeyPolicy?: HostKeyPolicy;
  /** Optional proxy or bastion chain configuration (H5 / #11). */
  proxyKind?: HostProxyKind;
  proxyJump?: string;
  proxyHost?: string;
  proxyPort?: number;
  proxyCommand?: string;
  /** Protocol-specific options (H6). */
  serialBaud?: number;
  serialDataBits?: string;
  moshUdpRange?: string;
  webdavPath?: string;
  webdavTls?: boolean;
  smbShare?: string;
  domain?: string;
  /** Session defaults (T4, T5, T12). */
  encoding?: string;
  backspace?: 'default' | 'del' | 'ctrl-h';
  keepaliveSec?: number;
  multiplexer?: HostMultiplexer;
  startupSnippet?: string;
  envVars?: HostEnvVar[];
  /** Tiphys-specific safety controls (#1, #2, #3, #14). */
  firewallOverride?: HostFirewallOverride;
  deadmanSec?: number;
  passiveRadar?: boolean;
  startRedacted?: boolean;
}

export interface WorkspaceProps {
  host: PreviewHost;
  onNavigate: (id: NavSectionId) => void;
}
