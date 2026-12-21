import { useState } from 'react';
import { Expand, Folder, OpenFolder, Search, Host, Inventory } from '@/shared/icons';
import { demoHosts } from '@/shared/preview';
import type { WorkspaceProps, PreviewHost } from '@/shared/types';

export function HostSidebar({
  host,
  onNavigate,
  onPick,
  tabs,
}: { onPick: (h: PreviewHost) => void; tabs: PreviewHost[] } & WorkspaceProps) {
  const [q, query] = useState('');
  const [closed, collapse] = useState<string[]>([]);
  const groups = [...new Set(demoHosts.map((h) => h.group))];
  const list = demoHosts.filter((h) =>
    [h.alias, h.address, h.group].join(' ').toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <h2>Select a host</h2>
      <p>Open a terminal preview or switch between sessions.</p>
      <button className="host-inventory" onClick={() => onNavigate('inventory')}>
        <Inventory width={18} height={18} />
        Host inventory
      </button>
      <label className="filter">
        <Search width={14} height={14} />
        <input
          aria-label="Search hosts"
          value={q}
          onChange={(e) => query(e.target.value)}
          placeholder="Search hosts"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && list.length === 1) onPick(list[0]);
          }}
        />
      </label>
      <div className="tree">
        {groups.map((group) => {
          const hosts = list.filter((h) => h.group === group);
          if (!hosts.length) return null;
          const open = Boolean(q) || !closed.includes(group);
          const FolderIcon = open ? OpenFolder : Folder;
          return (
            <div key={group}>
              <button
                className="folder"
                aria-expanded={open}
                onClick={() =>
                  collapse(open ? [...closed, group] : closed.filter((c) => c !== group))
                }
              >
                <Expand width={13} height={13} />
                <FolderIcon width={15} height={15} />
                {group}
                <span>{hosts.length}</span>
              </button>
              {open &&
                hosts.map((h) => (
                  <button
                    key={h.id}
                    className="host-node"
                    aria-current={(tabs.includes(h) && h.id === host.id) || undefined}
                    onClick={() => onPick(h)}
                  >
                    <Host width={14} height={14} />
                    {h.alias}
                    {tabs.includes(h) && <i className="online" />}
                  </button>
                ))}
            </div>
          );
        })}
        {!list.length && <p className="p-3 text-muted">No hosts found</p>}
      </div>
    </>
  );
}
