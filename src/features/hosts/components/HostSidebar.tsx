import { useState } from 'react';
import {
  ChevronDown,
  Folder,
  FolderOpen,
  Plus,
  Search,
  Server,
  ListTree,
  HardDriveDownload,
} from 'lucide-react';
import { demoHosts } from '@/shared/preview';
import type { WorkspaceProps, PreviewHost } from '@/shared/types';
import { IconButton } from '@/shared/ui';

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
      <div className="explorer-title">
        Hosts{' '}
        <IconButton title="Connection types" onClick={() => onNavigate('connections')}>
          <Plus />
        </IconButton>
      </div>
      <label className="filter">
        <Search size={14} />
        <input
          aria-label="Filter hosts"
          value={q}
          onChange={(e) => query(e.target.value)}
          placeholder="Filter hosts"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && list.length === 1) onPick(list[0]);
          }}
        />
      </label>
      <div className="tree">
        {groups.map((group) => {
          const hosts = list.filter((h) => h.group === group);
          if (!hosts.length) return null;
          const open = !closed.includes(group);
          const FolderIcon = open ? FolderOpen : Folder;
          return (
            <div key={group}>
              <button
                className="folder"
                aria-expanded={open}
                onClick={() =>
                  collapse(open ? [...closed, group] : closed.filter((c) => c !== group))
                }
              >
                <ChevronDown size={13} />
                <FolderIcon size={15} />
                {group}
                <span>{hosts.length}</span>
              </button>
              {open &&
                hosts.map((h) => (
                  <button
                    key={h.id}
                    className="host-node"
                    aria-current={h.id === host.id || undefined}
                    onClick={() => onPick(h)}
                  >
                    <Server size={14} />
                    {h.alias}
                    {tabs.includes(h) && <i className="online" />}
                  </button>
                ))}
            </div>
          );
        })}
        {!list.length && <p className="p-3 text-muted">No hosts found</p>}
      </div>
      <div className="tree-bottom">
        <button onClick={() => onNavigate('inventory')}>
          <ListTree size={15} />
          Host inventory
        </button>
        <button onClick={() => onNavigate('discovery')}>
          <HardDriveDownload size={15} />
          Import & discover
        </button>
      </div>
    </>
  );
}
