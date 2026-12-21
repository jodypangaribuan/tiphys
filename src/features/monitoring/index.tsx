import { useState } from 'react';
import { Charts, Tool, Action, Options, Rows } from '@/shared/ui';
import type { WorkspaceProps } from '@/shared/types';

export function MonitoringView({ host, onNavigate }: WorkspaceProps) {
  return (
    <Tool
      title="Host metrics"
      sub={host.alias + ' · Last minute'}
      actions={<Action onClick={() => onNavigate('incidents')}>Incident snapshot</Action>}
    >
      <Charts />
      <Options
        rows={[
          ['System', 'Ubuntu 24.04.2 LTS'],
          ['Uptime', '12 days, 4 hours'],
          ['Root filesystem', '42 GB used of 100 GB'],
          ['Network', '1.8 MB/s'],
          ['Sampling', 'Preview data'],
        ]}
      />
      <h2>Active processes</h2>
      <Rows head={['Process', 'PID', 'CPU', 'Memory']} rows={processes} />
    </Tool>
  );
}
const processes = [
  ['node', '1820', '12%', '680 MB'],
  ['nginx', '850', '3%', '112 MB'],
  ['redis-server', '923', '2%', '84 MB'],
];
export function Services({ host }: WorkspaceProps) {
  const [type, set] = useState('systemd');
  const [item, pick] = useState(0);
  return (
    <Tool
      title="Services & processes"
      sub={host.alias}
      actions={
        <select
          className="field"
          aria-label="Process source"
          value={type}
          onChange={(e) => {
            set(e.target.value);
            pick(0);
          }}
        >
          {['systemd', 'OpenRC', 'Processes', 'Containers'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      }
    >
      {type === 'Processes' ? (
        <Rows head={['Process', 'PID', 'CPU', 'Memory']} rows={processes} />
      ) : (
        <Rows
          head={['Name', 'State', 'Since']}
          rows={['nginx', 'redis', 'web-app'].map((n) => [n, 'Running', '6 days'])}
          selected={item}
          onPick={pick}
        />
      )}
      <div className="flex gap-2 my-4">
        <Action disabled>Restart</Action>
        <Action disabled>Stop</Action>
      </div>
    </Tool>
  );
}
export function WebWidget({ onNavigate }: WorkspaceProps) {
  const [widget, set] = useState('Service health');
  return (
    <Tool
      title="Web widgets"
      sub="Isolated panel preview"
      actions={<Action onClick={() => onNavigate('tunnels')}>Tunnels</Action>}
    >
      <div className="pair">
        <pre>deploy $ curl -I localhost{'\n'}HTTP/1.1 200 OK</pre>
        <div className="browser-pane p-4">
          <select
            className="field"
            aria-label="Widget"
            value={widget}
            onChange={(e) => set(e.target.value)}
          >
            <option>Service health</option>
            <option>Traffic</option>
          </select>
          {widget === 'Traffic' ? (
            <Charts />
          ) : (
            <Options
              rows={[
                ['Origin', 'localhost'],
                ['Status', '200 OK'],
                ['Response', '24 ms'],
              ]}
            />
          )}
        </div>
      </div>
    </Tool>
  );
}
