import { PanelBottom } from 'lucide-react';
import { useState } from 'react';
import {
  Success,
  Expand,
  SplitColumns,
  SplitRows,
  Lens,
  Close,
  Terminal,
  History,
  Snippet,
  Transfer,
  Tunnel,
  Session,
} from '@/shared/icons';
import { usePreviewHosts } from '@/shared/hosts';
import { containers, historyRows } from '@/shared/preview';
import type { WorkspaceProps, PreviewHost } from '@/shared/types';
import { IconButton } from '@/shared/ui';
import ship from '@/shared/ui/ship.svg';

function Output({ host, onNavigate }: WorkspaceProps) {
  const [table, showTable] = useState(false);
  const [note, setNote] = useState(false);
  const prompt = (
    <>
      <span className="user">
        {host.user}@{host.alias}
      </span>{' '}
      <span className="path">~/app</span> <span className="sigil">❯</span>{' '}
    </>
  );
  return (
    <section className="shell" aria-label={'Terminal preview for ' + host.alias}>
      <div>{prompt}fastfetch</div>
      <div className="fetch">
        <img src={ship} alt="" width="160" height="155" />
        <div>
          <div className="user">
            {host.user}
            <span className="text-ink">@</span>
            {host.alias}
          </div>
          <div className="text-muted">{'─'.repeat(host.alias.length + 7)}</div>
          {Object.entries({
            OS: 'Ubuntu 24.04.2 LTS',
            Kernel: '6.8.0-52-generic',
            Uptime: '12 days, 4 hours',
            Shell: 'zsh 5.9',
            CPU: 'AMD EPYC (4) @ 2.6 GHz',
            Memory: '3.20 GiB / 8.00 GiB',
          }).map(([k, v]) => (
            <div key={k}>
              <span className="user">{k}</span>: {v}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div>{prompt}docker ps</div>
        <button className="lens-button" aria-pressed={table} onClick={() => showTable(!table)}>
          <Lens width={12} height={12} />
          {table ? 'Raw' : 'Lens'}
        </button>
      </div>
      <div className={'docker-output ' + (table ? 'structured' : '')}>
        {['CONTAINER ID', 'IMAGE', 'STATUS', 'PORTS', 'NAMES'].map((x) => (
          <b key={x}>{x}</b>
        ))}
        {containers.flatMap((row) =>
          row.map((x, i) => (
            <span key={row[0] + i} className={i === 2 ? 'running' : ''}>
              {table && i === 3 ? (
                <button className="underline" onClick={() => onNavigate('tunnels')}>
                  {x}
                </button>
              ) : (
                x
              )}
            </span>
          )),
        )}
      </div>
      <button
        className="prompt"
        aria-label="Preview terminal input"
        onClick={() => setNote(!note)}
        title="Preview only"
      >
        {prompt}
        <span className="caret" />
      </button>
      {note && (
        <div className="text-muted text-xs">
          Preview only. This terminal does not send commands.
        </div>
      )}
    </section>
  );
}
const drawerPages = [
  ['memory', 'History', History],
  ['snippets', 'Snippets', Snippet],
  ['transfers', 'Transfers', Transfer],
  ['tunnels', 'Tunnels', Tunnel],
] as const;
export function TerminalPane({
  host,
  onNavigate,
  other,
}: WorkspaceProps & { other?: PreviewHost }) {
  const { hosts } = usePreviewHosts();
  const [split, change] = useState<'columns' | 'rows' | null>(null);
  const [drawer, open] = useState<number | null>(() => (window.innerHeight >= 740 ? 0 : null));
  const rows = [
    historyRows,
    [
      ['Health', 'curl -I localhost', 'HTTP'],
      ['Storage', 'df -h', 'Disk'],
      ['Logs', 'journalctl -u nginx', 'Service'],
    ],
    [
      ['14:24', 'app.conf', '4 KB'],
      ['14:20', 'release.tar.gz', '24 MB'],
    ],
    [
      ['Postgres', 'localhost:5432', '34 min'],
      ['Redis', 'localhost:6379', '34 min'],
    ],
  ];
  return (
    <div className="terminal-work">
      <h1 className="sr-only">Terminal preview</h1>
      <div className="session-bar">
        <Terminal width={16} height={16} />
        <span className="truncate">
          {host.user}@{host.address}
        </span>
        <span className={'env ' + host.group}>
          {host.group === 'Production' ? 'Prod' : host.group}
        </span>
        <div className="ml-auto flex gap-0.5">
          <IconButton title="Session settings" onClick={() => onNavigate('sessions')}>
            <Session />
          </IconButton>
          <IconButton
            title="Split side by side"
            aria-pressed={split === 'columns'}
            onClick={() => change(split === 'columns' ? null : 'columns')}
          >
            <SplitColumns />
          </IconButton>
          <IconButton
            title="Split vertically"
            aria-pressed={split === 'rows'}
            onClick={() => change(split === 'rows' ? null : 'rows')}
          >
            <SplitRows />
          </IconButton>
          <IconButton
            title="Toggle bottom panel"
            aria-pressed={drawer !== null}
            onClick={() => open(drawer === null ? 0 : null)}
          >
            <PanelBottom strokeWidth={1.85} />
          </IconButton>
        </div>
      </div>
      <div className={'panes ' + (split ?? '')}>
        <Output host={host} key={host.id} onNavigate={onNavigate} />
        {split && (
          <Output
            host={other ?? hosts.find((h) => h.id !== host.id) ?? host}
            onNavigate={onNavigate}
          />
        )}
      </div>
      <div className="mobile-keys" aria-label="Mobile keyboard preview">
        {['Esc', 'Ctrl', 'Tab', '↑', '↓', '←', '→', 'tmux'].map((k) => (
          <kbd key={k}>{k}</kbd>
        ))}
      </div>
      {drawer !== null && (
        <div className="drawer">
          <div className="drawer-head">
            {drawerPages.map(([id, label, Icon], i) => (
              <button key={id} aria-pressed={drawer === i} onClick={() => open(i)}>
                <Icon width={14} height={14} />
                {label}
              </button>
            ))}
            <div className="ml-auto flex">
              <IconButton
                title={'Open ' + drawerPages[drawer][1]}
                onClick={() => onNavigate(drawerPages[drawer][0])}
              >
                <Expand className="rotate-180" />
              </IconButton>
              <IconButton title="Hide bottom panel" onClick={() => open(null)}>
                <Close />
              </IconButton>
            </div>
          </div>
          <div className="drawer-body">
            {rows[drawer].map(([time, command, duration]) => (
              <button key={command} onClick={() => onNavigate(drawerPages[drawer][0])}>
                <Success width={14} height={14} className="running" />
                <span>{time}</span>
                <code>{command}</code>
                <span>{duration}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
