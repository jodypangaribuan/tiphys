import { useState } from 'react';
import { Action, Options, Tool } from '@/shared/ui';
import type { WorkspaceProps } from '@/shared/types';
export function SharingView({ host }: WorkspaceProps) {
  const [duration, set] = useState('30');
  const [scope, choose] = useState('Service logs');
  return (
    <Tool title="Borrow access" sub="Read-only session preview">
      <div className="form-row">
        <label>
          Evidence
          <select className="field" value={scope} onChange={(e) => choose(e.target.value)}>
            <option>Service logs</option>
            <option>Host metrics</option>
            <option>Incident report</option>
          </select>
        </label>
        <label>
          Duration
          <select className="field" value={duration} onChange={(e) => set(e.target.value)}>
            {[15, 30, 60].map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </select>
        </label>
      </div>
      <h2>Access preview</h2>
      <Options
        rows={[
          ['Host', host.alias],
          ['Allowed', scope + ' for ' + duration + ' minutes'],
          ['Shell and file writes', 'Denied'],
          ['Credentials', 'Excluded'],
        ]}
      />
      <div className="mt-5">
        <Action disabled>Create temporary grant</Action>
      </div>
    </Tool>
  );
}
