import { useState } from 'react';
import { Action, Tool, Rows } from '@/shared/ui';
import type { WorkspaceProps } from '@/shared/types';
export function TunnelsView({ host }: WorkspaceProps) {
  const [mode, set] = useState('Local');
  return (
    <Tool
      title="Tunnels"
      sub={host.alias + ' · Checkout preset'}
      actions={<Action disabled>Start preset</Action>}
    >
      <Rows
        head={['Forward', 'Bind', 'Destination', 'Traffic', 'Time left']}
        rows={[
          ['Postgres', '127.0.0.1:5432', 'db-primary:5432', '2.1 MB', '34 min'],
          ['Redis', '127.0.0.1:6379', 'redis-01:6379', '84 KB', '34 min'],
        ]}
      />
      <h2>New forward</h2>
      <div className="form-row">
        <label>
          Mode
          <select className="field" value={mode} onChange={(e) => set(e.target.value)}>
            <option>Local</option>
            <option>Remote</option>
            <option>Dynamic / SOCKS5</option>
          </select>
        </label>
        <label>
          Listen
          <input className="field" defaultValue="127.0.0.1:8080" />
        </label>
        {mode !== 'Dynamic / SOCKS5' && (
          <label>
            Destination
            <input className="field" defaultValue="localhost:80" />
          </label>
        )}
        <label>
          Expire after
          <select className="field">
            <option>1 hour</option>
            <option>4 hours</option>
          </select>
        </label>
      </div>
    </Tool>
  );
}
