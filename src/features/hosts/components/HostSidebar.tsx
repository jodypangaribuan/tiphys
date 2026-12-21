import { Search, Server } from 'lucide-react';
import { useMemo, useState } from 'react';
import { NAV_ITEMS } from '@/app/navigation';
import type { Environment, HostProfile, NavSectionId } from '@/shared/types';

interface HostSidebarProps {
  hosts: HostProfile[];
  selectedAlias: string | null;
  activeSection: NavSectionId;
  loading: boolean;
  onSelectHost: (alias: string) => void;
  onChangeSection: (section: NavSectionId) => void;
}

const ENV_BADGE: Record<Environment, string> = {
  prod: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  staging: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  dev: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
};

const GROUPS: Array<{ id: 'core' | 'ops' | 'network'; label: string }> = [
  { id: 'core', label: 'Cockpit' },
  { id: 'ops', label: 'Operations' },
  { id: 'network', label: 'Network & Access' },
];

export function HostSidebar({
  hosts,
  selectedAlias,
  activeSection,
  loading,
  onSelectHost,
  onChangeSection,
}: HostSidebarProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return hosts;
    return hosts.filter(
      (h) => h.alias.toLowerCase().includes(q) || h.hostname.toLowerCase().includes(q),
    );
  }, [hosts, query]);

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-800/80 bg-slate-950">
      <div className="flex items-center gap-2.5 border-b border-slate-800/80 px-4 py-3.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-teal-400/40 bg-slate-900 font-mono text-xs font-bold text-teal-300">
          &gt;_
        </div>
        <div>
          <p className="text-sm font-semibold tracking-tight text-slate-100">tiphys</p>
          <p className="text-[11px] text-slate-500">terminal cockpit</p>
        </div>
      </div>

      <nav className="max-h-80 overflow-y-auto border-b border-slate-800/80 p-2">
        {GROUPS.map((group) => (
          <div key={group.id} className="mb-2 last:mb-0">
            <p className="px-2 pb-1 text-[10px] font-semibold tracking-wider text-slate-600 uppercase">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.group === group.id).map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSection(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition ${
                      active
                        ? 'bg-teal-500/15 text-teal-200'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter hosts..."
            className="w-full rounded-md border border-slate-800 bg-slate-900/70 py-1.5 pr-2.5 pl-8 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-teal-500/50"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-3">
        <p className="px-2 pb-1.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
          SSH Config Hosts ({filtered.length})
        </p>

        {loading ? (
          <p className="px-2 py-4 text-xs text-slate-500">Reading ~/.ssh/config...</p>
        ) : filtered.length === 0 ? (
          <p className="px-2 py-4 text-xs text-slate-500">
            No hosts loaded yet. Launch via <code className="text-slate-300">pnpm tauri dev</code>{' '}
            to read your local SSH config.
          </p>
        ) : (
          <ul className="space-y-1">
            {filtered.map((host) => {
              const isSelected = host.alias === selectedAlias;
              return (
                <li key={host.alias}>
                  <button
                    type="button"
                    onClick={() => onSelectHost(host.alias)}
                    className={`flex w-full items-start justify-between gap-2 rounded-md border px-2.5 py-2 text-left transition ${
                      isSelected
                        ? 'border-teal-500/40 bg-slate-900 text-slate-100'
                        : 'border-transparent text-slate-400 hover:bg-slate-900/60 hover:text-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Server className="h-3 w-3 shrink-0 text-slate-500" />
                        <span className="truncate text-xs font-medium">{host.alias}</span>
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[10px] text-slate-500">
                        {host.user ? `${host.user}@` : ''}
                        {host.hostname}:{host.port}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-semibold uppercase ${ENV_BADGE[host.environment]}`}
                    >
                      {host.environment}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
