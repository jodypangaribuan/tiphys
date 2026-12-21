import { useState } from 'react';
import { Action, Rows, Tool } from '@/shared/ui';
export function RadarView() {
  const [read, mark] = useState(false);
  return (
    <Tool
      title="Expiry radar"
      sub="Observations from the last session"
      actions={
        <Action onClick={() => mark(!read)}>{read ? 'Show all' : 'Dismiss reviewed'}</Action>
      }
    >
      <Rows
        head={['Host', 'Finding', 'Value', 'Window']}
        rows={[
          ['web-prod-01', 'TLS expiry', '9 days', '14 days'],
          ['db-primary', 'Disk usage', '88%', '85%'],
          ['redis-01', 'Reboot required', 'Pending', 'Next maintenance'],
        ].slice(read ? 2 : 0)}
      />
    </Tool>
  );
}
