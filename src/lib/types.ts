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

export type ActiveView = 'terminal' | 'sftp' | 'guardrails' | 'timemachine';
