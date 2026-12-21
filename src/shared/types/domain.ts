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

export interface PreviewHost {
  id: string;
  alias: string;
  address: string;
  group: string;
  user: string;
  latency: number;
}

export interface WorkspaceProps {
  host: PreviewHost;
  onNavigate: (id: NavSectionId) => void;
}
