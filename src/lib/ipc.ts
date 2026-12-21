import { invoke } from '@tauri-apps/api/core';
import type {
  Environment,
  FirewallVerdict,
  HostProfile,
  LineDiff,
  RedactionResult,
} from './types';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function listSshHosts(): Promise<HostProfile[]> {
  if (!isTauriRuntime()) {
    return [];
  }
  return invoke<HostProfile[]>('list_ssh_hosts');
}

export async function checkCommandSafety(
  command: string,
  environment: Environment,
  isPaste: boolean,
): Promise<FirewallVerdict> {
  if (!isTauriRuntime()) {
    return {
      risk: 'safe',
      requiresConfirmation: false,
      findings: [
        {
          rule: 'browser-preview',
          message: 'Run inside `pnpm tauri dev` to execute the Rust firewall engine.',
          risk: 'safe',
        },
      ],
      sanitized: command,
    };
  }
  return invoke<FirewallVerdict>('check_command_safety', {
    command,
    environment,
    isPaste,
  });
}

export async function redactSecrets(text: string): Promise<RedactionResult> {
  if (!isTauriRuntime()) {
    return {
      output: text,
      redactionCount: 0,
    };
  }
  return invoke<RedactionResult>('redact_secrets', { text });
}

export async function diffConfigText(before: string, after: string): Promise<LineDiff> {
  if (!isTauriRuntime()) {
    return {
      additions: 0,
      deletions: 0,
      lines: [],
    };
  }
  return invoke<LineDiff>('diff_config_text', { before, after });
}
