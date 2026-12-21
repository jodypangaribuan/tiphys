import { useState } from 'react';
import { Rows, Tool, Action } from '@/shared/ui';
import type { WorkspaceProps } from '@/shared/types';
export function DriftDiffView({ host, onNavigate }: WorkspaceProps) {
  const [changes, filter] = useState(true);
  const rows = [
    ['checkout upstream', '8080', '8081'],
    ['Runtime', 'Node 22', 'Node 22'],
    ['Port 8081', 'Closed', 'Listening'],
    ['Service', 'nginx active', 'nginx active'],
    ['API_TOKEN', '••••••', '••••••'],
  ];
  return (
    <Tool
      title="Drift diff"
      sub="Checkout service"
      actions={<Action onClick={() => onNavigate('time-machine')}>Compare configs</Action>}
    >
      <label className="mb-4 flex gap-2 items-center">
        <input type="checkbox" checked={changes} onChange={() => filter(!changes)} />
        Differences only
      </label>
      <Rows
        head={[
          'Resource',
          host.alias === 'api-staging' ? 'web-prod-01' : 'api-staging',
          host.alias,
        ]}
        rows={rows.filter(([, a, b]) => !changes || a !== b)}
      />
    </Tool>
  );
}
