import { useEffect, useState } from 'react';
import { isTauriRuntime, listConnectionProviders } from '@/shared/ipc';
import type { ConnectionProvider } from '@/shared/types';

const labels = {
  terminal: 'Terminal',
  files: 'File transfer',
  desktop: 'Remote desktop',
  integration: 'Integrations',
} satisfies Record<ConnectionProvider['group'], string>;

export function Providers() {
  const [providers, setProviders] = useState<ConnectionProvider[] | null>(null);

  useEffect(() => {
    let active = true;
    void listConnectionProviders().then(
      (items) => {
        if (active) setProviders(items);
      },
      () => {
        if (active) setProviders([]);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  if (!isTauriRuntime())
    return (
      <>
        <p>Open the desktop app to check availability. These groups show the planned layout.</p>
        <dl className="options">
          <div>
            <dt>Terminal</dt>
            <dd>SSH, Mosh, Serial, Telnet</dd>
          </div>
          <div>
            <dt>File transfer</dt>
            <dd>SFTP, SCP, FTP, WebDAV, SMB</dd>
          </div>
          <div>
            <dt>Remote desktop</dt>
            <dd>RDP, VNC</dd>
          </div>
          <div>
            <dt>Integrations</dt>
            <dd>Docker, Compose, Kubernetes, Proxmox, WSL</dd>
          </div>
        </dl>
      </>
    );
  if (!providers) return <p role="status">Loading connection types…</p>;
  if (!providers.length) return <p role="alert">Connection types unavailable.</p>;

  return (
    <div className="grid gap-x-10 gap-y-6 min-[960px]:grid-cols-2">
      {Object.entries(labels).map(([group, label]) => (
        <section key={group}>
          <h2>{label}</h2>
          <dl className="divide-y divide-line">
            {providers
              .filter((item) => item.group === group)
              .map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-2">
                  <dt>{item.label}</dt>
                  <dd className={item.status === 'importOnly' ? 'text-accent' : 'text-muted'}>
                    {item.status === 'importOnly' ? 'Profile import only' : 'Planned'}
                  </dd>
                </div>
              ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
