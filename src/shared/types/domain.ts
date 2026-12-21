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

export type NavSectionId =
  | 'terminal'
  | 'sftp'
  | 'guardrails'
  | 'time-machine'
  | 'drift'
  | 'broadcast'
  | 'memory'
  | 'topology'
  | 'tunnels'
  | 'incidents'
  | 'radar'
  | 'sharing';
