import { useState } from 'react';
import { Tool, Action, Rows } from '@/shared/ui';
import type { WorkspaceProps } from '@/shared/types';
import { historyRows, containers } from '@/shared/preview';

export function CommandMemoryView({ host, onNavigate }: WorkspaceProps) {
  const [q, set] = useState('');
  return (
    <Tool
      title="Command memory"
      sub={host.alias + ' · ~/app'}
      actions={<Action onClick={() => onNavigate('snippets')}>Open runbooks</Action>}
    >
      <input
        className="field mb-4 w-full"
        placeholder="Filter command history"
        aria-label="Filter commands"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <Rows
        head={['Command', 'Time', 'Duration', 'Exit']}
        rows={historyRows
          .filter((r) => r[1].includes(q))
          .map(([t, c, d]) => [<code>{c}</code>, t, d, '0'])}
      />
    </Tool>
  );
}

export function Lens({ onNavigate }: WorkspaceProps) {
  const [q, set] = useState('');
  const [sort, order] = useState(false);
  const rows = containers.filter((row) => row.join(' ').includes(q));
  if (sort) rows.sort((a, b) => a[1].localeCompare(b[1]));
  return (
    <Tool
      title="Output lens"
      sub="docker ps"
      actions={
        <Action onClick={() => order(!sort)}>{sort ? 'Original order' : 'Sort by image'}</Action>
      }
    >
      <input
        className="field mb-4"
        placeholder="Filter output"
        aria-label="Filter output"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <Rows
        head={['Container', 'Image', 'Status', 'Port', 'Name']}
        rows={rows.map(([a, b, c, d, e]) => [
          a,
          b,
          c,
          <button className="text-accent underline" onClick={() => onNavigate('tunnels')}>
            {d}
          </button>,
          e,
        ])}
      />
    </Tool>
  );
}
export function Snippets({ onNavigate }: WorkspaceProps) {
  const [service, set] = useState('nginx');
  return (
    <Tool
      title="Snippets & runbooks"
      sub="Service diagnostics"
      actions={<Action onClick={() => onNavigate('broadcast')}>Canary broadcast</Action>}
    >
      <label className="flex gap-3 items-center mb-4">
        Service
        <input className="field" value={service} onChange={(e) => set(e.target.value)} />
      </label>
      <pre>{'systemctl status ' + service + '\n' + 'journalctl -u ' + service + ' -n 50'}</pre>
      <h2>Library</h2>
      <Rows
        head={['Snippet', 'Template']}
        rows={[
          ['Service status', 'systemctl status {{service}}'],
          ['Recent logs', 'journalctl -u {{service}} -n 50'],
        ]}
      />
    </Tool>
  );
}
export function Recordings({ host }: WorkspaceProps) {
  const [value, seek] = useState(31);
  return (
    <Tool
      title="Session recordings"
      sub={host.alias + ' · Redacted playback'}
      actions={<Action disabled>Start recording</Action>}
    >
      <pre>
        {historyRows
          .slice()
          .reverse()
          .slice(0, 1 + Math.floor(value / 30))
          .map((r) => r[0] + '  $ ' + r[1])
          .join('\n')}
      </pre>
      <div className="mt-4 flex gap-3">
        <input
          type="range"
          className="flex-1 accent-teal-300"
          aria-label="Playback position"
          max={90}
          value={value}
          onChange={(e) => seek(+e.target.value)}
        />
        {value} / 90 s
      </div>
    </Tool>
  );
}
