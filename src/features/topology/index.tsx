import { useState } from 'react';
import { Laptop, Waypoints, Server } from 'lucide-react';
import { Action, Tool, Options } from '@/shared/ui';
import type { WorkspaceProps } from '@/shared/types';
export function TopologyView({ host, onNavigate }: WorkspaceProps) {
  const [failed, set] = useState(false);
  return (
    <Tool
      title="Route topology"
      sub={host.alias + ' · SSH via bastion'}
      actions={
        <Action onClick={() => set(!failed)}>{failed ? 'Reset preview' : 'Preview timeout'}</Action>
      }
    >
      <ol className="route">
        {(
          [
            ['This device', 'Local', Laptop],
            ['bastion-sg', failed ? 'Timed out' : '8 ms', Waypoints],
            [host.alias, failed ? 'Unverified' : host.latency + ' ms', Server],
          ] as const
        ).map(([label, time, Icon], i) => (
          <li key={i} className={failed && i === 1 ? 'text-amber-300' : ''}>
            <Icon size={20} />
            <span>{String(label)}</span>
            <span>{String(time)}</span>
          </li>
        ))}
      </ol>
      <Options
        rows={[
          ['Route status', failed ? 'First failure at bastion-sg' : 'Reachable in preview'],
          ['ProxyJump', 'bastion-sg'],
          ['Key isolation', <Action onClick={() => onNavigate('vault')}>Review identities</Action>],
        ]}
      />
    </Tool>
  );
}
