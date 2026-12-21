import { useState } from 'react';
import { Action, Options, Rows, Tool } from '@/shared/ui';
import type { WorkspaceProps } from '@/shared/types';

export function Recovery({ host }: WorkspaceProps) {
  const [seconds, set] = useState('60');
  const [path, file] = useState('/etc/ssh/sshd_config');
  return (
    <Tool
      title="Anti-lockout"
      sub={host.alias + ' · Recovery plan'}
      actions={<Action disabled>Arm rollback</Action>}
    >
      <div className="form-row">
        <label>
          Protected configuration
          <select value={path} onChange={(e) => file(e.target.value)} className="field">
            {[
              '/etc/ssh/sshd_config',
              '/etc/ufw/ufw.conf',
              '/etc/iptables/rules.v4',
              '/etc/netplan/01-netcfg.yaml',
            ].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          Deadline
          <select value={seconds} onChange={(e) => set(e.target.value)} className="field">
            {[60, 90, 120].map((t) => (
              <option key={t} value={t}>
                {t} seconds
              </option>
            ))}
          </select>
        </label>
      </div>
      <Options
        rows={[
          ['Before applying', 'Capture ' + path],
          ['After applying', 'Verify a fresh SSH connection'],
          ['If verification fails', 'Restore snapshot after ' + seconds + ' s'],
          ['Timer', 'Not armed'],
        ]}
      />
    </Tool>
  );
}
export function Vault({ host }: WorkspaceProps) {
  return (
    <Tool title="Vault & keys" sub="Identity plan · No credentials loaded">
      <h2>Per-host key isolation</h2>
      <Rows
        head={['Hop', 'Mapped identity', 'Forwarding']}
        rows={[
          ['bastion-sg', 'Work key · Ed25519', 'Off'],
          [host.alias, 'Deploy key · Ed25519', 'Off'],
        ]}
      />
      <Options
        rows={[
          ['Host fingerprint', 'Requires independent verification'],
          ['Credential sources', 'Password, SSH key, agent, smartcard, FIDO2'],
          ['Database', 'Local SQLite / SQLCipher'],
        ]}
      />
      <h2>Backup & restore</h2>
      <p>JSON contains inventory metadata only. Portable vault backups require a passphrase.</p>
      <div className="mt-4 flex gap-2 flex-wrap">
        {['Import', 'Export JSON', 'Encrypted backup', 'Restore'].map((a) => (
          <Action key={a} disabled>
            {a}
          </Action>
        ))}
      </div>
    </Tool>
  );
}
export function Team({ onNavigate }: WorkspaceProps) {
  return (
    <Tool
      title="Team & identity"
      sub="Demo organization"
      actions={<Action onClick={() => onNavigate('permissions')}>Permissions</Action>}
    >
      <Rows
        head={['Role', 'Host access', 'Sharing']}
        rows={[
          ['Owner', 'All workspaces', 'Manage'],
          ['Operator', 'Assigned groups', 'By policy'],
          ['Observer', 'Selected evidence', 'Denied'],
        ]}
      />
      <h2>Enterprise sign-in</h2>
      <Options
        rows={[
          ['OIDC single sign-on', 'Unconfigured'],
          ['LDAP directory', 'Unconfigured'],
          ['Group mapping', 'No rules'],
        ]}
      />
    </Tool>
  );
}
export function Permissions({ host }: WorkspaceProps) {
  return (
    <Tool title="Permissions" sub="External access · No active grants">
      <Rows
        head={['Client', 'Scope', 'Expires']}
        rows={['API bridge', 'MCP client', 'AI assistant', 'Extensions'].map((a) => [
          a,
          'Denied',
          'N/A',
        ])}
      />
      <h2>Grant preview</h2>
      <Options
        rows={[
          ['Resource', host.alias],
          ['Scope', 'Selected redacted output'],
          ['Duration', '15 minutes'],
        ]}
      />
      <div className="mt-4">
        <Action disabled>Grant access</Action>
      </div>
    </Tool>
  );
}
