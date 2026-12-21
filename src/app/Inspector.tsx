import { Tunnel, Forward, Identity, Guard, Hop, Close } from '@/shared/icons';
import { Charts, IconButton, Options } from '@/shared/ui';
import type { WorkspaceProps } from '@/shared/types';

export function Inspector({ host, onNavigate, close }: WorkspaceProps & { close: () => void }) {
  return (
    <aside className="inspector" aria-label="Session inspector">
      <div className="tab-height px-4 flex items-center justify-between font-semibold">
        Inspector
        <IconButton title="Close inspector" onClick={close}>
          <Close />
        </IconButton>
      </div>
      <div className="overflow-y-auto">
        <section>
          <div className="flex items-center gap-2 mb-3">
            <strong className="text-sm truncate">{host.alias}</strong>
            <span className={'env ' + host.group}>
              {host.group === 'Production' ? 'Prod' : host.group}
            </span>
          </div>
          <Options
            rows={[
              ['Address', host.address],
              ['System', 'Ubuntu 24.04'],
              ['Latency', host.latency + ' ms'],
              ['Uptime', '12d 4h 32m'],
            ]}
          />
        </section>
        <section>
          <button className="panel-title" onClick={() => onNavigate('monitoring')}>
            Resources
            <Forward />
          </button>
          <Charts />
          <div className="disk">
            <span>Disk</span>
            <span>42 / 100 GB</span>
          </div>
          <div className="track">
            <i style={{ width: '42%' }} />
          </div>
        </section>
        <section>
          <button className="panel-title" onClick={() => onNavigate('topology')}>
            Connection
            <Forward />
          </button>
          {(
            [
              ['topology', Hop, 'Route', '2 hops'],
              ['vault', Identity, 'Identity', 'Ed25519'],
              ['tunnels', Tunnel, 'Tunnels', '2'],
              ['guardrails', Guard, 'Guardrails', 'Inspect'],
            ] as const
          ).map(([id, Icon, label, detail]) => (
            <button key={id} className="context-link" onClick={() => onNavigate(id)}>
              <Icon width={15} height={15} />
              {label}
              <span>{detail}</span>
            </button>
          ))}
        </section>
      </div>
    </aside>
  );
}
