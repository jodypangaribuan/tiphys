import { useState } from 'react';
import { usePreviewHosts } from '@/shared/hosts';
import { Action, Rows, Tool } from '@/shared/ui';
import type { WorkspaceProps } from '@/shared/types';
export function BroadcastView({ host, onNavigate }: WorkspaceProps) {
  const { hosts } = usePreviewHosts();
  const [canaryId, select] = useState(host.id);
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
        rows={hosts.map((h) => [
          <input
            type="radio"
            aria-label={h.alias}
            key={h.id}
            checked={canaryId === h.id}
            onChange={() => {
              select(h.id);
              set(false);
            }}
          />,
          h.alias,
          preview && canaryId === h.id ? '0' : '',
          preview && canaryId === h.id ? 'Passed' : 'Waiting',
        ])}
      />
    </Tool>
  );
}
