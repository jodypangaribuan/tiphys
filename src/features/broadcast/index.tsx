import { useState } from 'react';
import { usePreviewHosts } from '@/shared/hosts';
import { Action, Rows, Tool } from '@/shared/ui';
import type { WorkspaceProps } from '@/shared/types';
export function BroadcastView({ host, onNavigate }: WorkspaceProps) {
  const { hosts } = usePreviewHosts();
  const [canary, select] = useState(host.alias);
  const [preview, set] = useState(false);
  return (
    <Tool
      title="Canary broadcast"
      sub="Review one result before promoting to the rest of the group."
      actions={<Action onClick={() => onNavigate('guardrails')}>Inspect command</Action>}
    >
      <textarea
        className="editor"
        aria-label="Broadcast command"
        rows={3}
        defaultValue="systemctl is-active nginx"
        onChange={() => set(false)}
      />
      <div className="my-4 flex items-center gap-3 flex-wrap">
        <Action onClick={() => set(!preview)}>
          {preview ? 'Clear result' : 'Preview success'}
        </Action>
        <Action disabled>Promote batch</Action>
        <span className="text-muted">Stop on first failure</span>
      </div>
      <Rows
        head={['Canary', 'Host', 'Exit', 'Health check']}
        rows={hosts.slice(0, host.group === 'Production' ? 4 : 8).map((h) => [
          <input
            type="radio"
            aria-label={h.alias}
            key={h.id}
            checked={canary === h.alias}
            onChange={() => {
              select(h.alias);
              set(false);
            }}
          />,
          h.alias,
          preview && canary === h.alias ? '0' : '',
          preview && canary === h.alias ? 'Passed' : 'Waiting',
        ])}
      />
    </Tool>
  );
}
