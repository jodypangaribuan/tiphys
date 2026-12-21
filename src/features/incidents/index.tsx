import { useState } from 'react';
import { Action, Tool } from '@/shared/ui';
import type { WorkspaceProps } from '@/shared/types';
const sections = [
  'Uptime and load',
  'Memory and filesystems',
  'Listening ports',
  'Processes and failed services',
  'Kernel and application logs',
];
export function IncidentsView({ host }: WorkspaceProps) {
  const [picked, set] = useState(sections);
  return (
    <Tool
      title="Incident snapshot"
      sub={host.alias + ' · Redacted evidence'}
      actions={<Action disabled>Collect bundle</Action>}
    >
      <div className="pair">
        <div>
          {sections.map((s) => (
            <label className="choice" key={s}>
              <input
                type="checkbox"
                checked={picked.includes(s)}
                onChange={() =>
                  set(picked.includes(s) ? picked.filter((v) => v !== s) : [...picked, s])
                }
              />
              {s}
            </label>
          ))}
        </div>
        <pre>
          {'snapshot/\n' +
            picked.map((s) => '  ' + s.toLowerCase().replaceAll(' ', '-') + '.txt').join('\n')}
        </pre>
      </div>
      <h2>Handoff note</h2>
      <textarea
        className="editor"
        rows={4}
        aria-label="Handoff note"
        placeholder="What changed, what was verified and what remains unknown?"
      />
    </Tool>
  );
}
