import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useCustomization } from '@/shared/customization';
import { usePreviewHosts } from '@/shared/hosts';
import { Expand, Folder, OpenFolder, Search, Host, Inventory } from '@/shared/icons';
import type { WorkspaceProps, PreviewHost } from '@/shared/types';

export function HostSidebar({
  host,
  onNavigate,
  onPick,
  onNewHost,
  tabs,
}: {
  onPick: (h: PreviewHost) => void;
  onNewHost?: () => void;
  tabs: PreviewHost[];
} & WorkspaceProps) {
  const { hosts: allHosts } = usePreviewHosts();
  const { getCategoryForHost } = useCustomization();
  const [q, query] = useState('');
  const [closed, collapse] = useState<string[]>([]);
  const tabIdSet = new Set(tabs.map((t) => t.id));
  const items = allHosts.map((h) => ({ host: h, category: getCategoryForHost(h) }));
  const groups = [...new Set(items.map((item) => item.category.name))];
  const list = items.filter(({ host: h, category }) =>
    [h.alias, h.address, h.user, category.name].join(' ').toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <h2>Select a host</h2>
      <p>Open a terminal preview or switch between sessions.</p>
      <div className="flex flex-col gap-1.5">
        <button className="host-inventory" onClick={() => onNavigate('inventory')}>
          <Inventory width={18} height={18} />
          Host inventory
        </button>
        {onNewHost && (
          <button className="host-inventory" onClick={onNewHost}>
            <Plus size={16} />
            New host
          </button>
        )}
      </div>
      <label className="filter">
        <Search width={14} height={14} />
        <input
          aria-label="Search hosts"
          value={q}
          onChange={(e) => query(e.target.value)}
          placeholder="Search hosts"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && list.length === 1) onPick(list[0].host);
          }}
        />
      </label>
      <div className="tree">
        {groups.map((group) => {
          const groupHosts = list.filter((item) => item.category.name === group);
          if (!groupHosts.length) return null;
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
                <span>{groupHosts.length}</span>
              </button>
              {open &&
                groupHosts.map(({ host: h }) => (
                  <button
                    key={h.id}
                    className="host-node"
                    aria-current={(tabIdSet.has(h.id) && h.id === host.id) || undefined}
                    onClick={() => onPick(h)}
                  >
                    <Host width={14} height={14} />
                    {h.alias}
                    {tabIdSet.has(h.id) && <i className="online" />}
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
