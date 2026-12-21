import { useState } from 'react';
import { demoHosts } from '@/shared/preview';
import type { HostProfile, PreviewHost, WorkspaceProps } from '@/shared/types';
import { listSshHosts, isTauriRuntime } from '@/shared/ipc';
import { Action, Options, Rows, Tool } from '@/shared/ui';

export function Inventory({
  host,
  onNavigate,
  onPick,
}: WorkspaceProps & { onPick: (h: PreviewHost) => void }) {
  const [q, set] = useState('');
  const hosts = demoHosts.filter((h) =>
    [h.alias, h.group, h.address].join(' ').toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <Tool
      title="Host inventory"
      sub="Demo workspace"
      actions={<Action onClick={() => onNavigate('connections')}>Connection types</Action>}
    >
      <div className="mb-4 flex flex-wrap gap-2">
        <input
          className="field flex-1"
          placeholder="Search by host, group or address"
          aria-label="Search inventory"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        <Action onClick={() => onNavigate('discovery')}>Import & discover</Action>
      </div>
      <Rows
        head={['Host', 'Group', 'Address', 'Protocol']}
        selected={hosts.indexOf(host)}
        onPick={(i) => onPick(hosts[i])}
        rows={hosts.map((h) => [
          h.alias,
          <span className={'env ' + h.group}>{h.group}</span>,
          h.address,
          'SSH',
        ])}
      />
      {!hosts.length && <p className="p-4">No hosts match this search.</p>}
    </Tool>
  );
}

export function Discovery({ onNavigate }: WorkspaceProps) {
  const [profiles, set] = useState<HostProfile[] | null>(null);
  const [error, failed] = useState(false);
  const [loading, wait] = useState(false);
  const [query, search] = useState('');
  async function read() {
    wait(true);
    failed(false);
    try {
      set(await listSshHosts());
    } catch {
      failed(true);
      set(null);
    } finally {
      wait(false);
    }
  }
  const list = profiles?.filter((h) =>
    [h.alias, h.hostname].some((v) => v.toLowerCase().includes(query.toLowerCase())),
  );
  return (
    <Tool title="Import & discover" sub="Local profiles stay separate from the demo workspace.">
      <h2>OpenSSH</h2>
      <p>Read ~/.ssh/config locally. Includes and wildcard rules are skipped in this build.</p>
      <div className="my-4 flex flex-wrap gap-3">
        <button className="primary-button" disabled={!isTauriRuntime() || loading} onClick={read}>
          {loading ? 'Reading…' : profiles ? 'Reload profiles' : 'Read local profiles'}
        </button>
        {profiles && (
          <input
            className="field"
            aria-label="Filter local profiles"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Filter local profiles"
          />
        )}
      </div>
      {!isTauriRuntime() && <p>Local profiles are available in the desktop app.</p>}
      {error && <p role="alert">Could not read the local SSH configuration.</p>}
      {list &&
        (list.length ? (
          <Rows
            head={['Alias', 'Address', 'Port', 'Environment', 'Jump host']}
            rows={list.map((h) => [
              h.alias,
              h.hostname,
              h.port,
              h.environment,
              h.proxyJump ?? 'Direct',
            ])}
          />
        ) : (
          <p>No matching profiles</p>
        ))}
      <h2>Other sources</h2>
      <Options
        rows={[
          ['Cloud inventory', 'Auto-sync and provisioning planned'],
          [
            'Kubernetes & Docker',
            <Action onClick={() => onNavigate('connections')}>See providers</Action>,
          ],
          ['Vault backup', <Action onClick={() => onNavigate('vault')}>Backup options</Action>],
        ]}
      />
    </Tool>
  );
}
