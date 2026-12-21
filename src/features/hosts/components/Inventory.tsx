import { ArrowRight, Palette, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { type CSSProperties, useMemo, useState } from 'react';
import {
  guardLevelDescription,
  guardLevelLabel,
  hexWithAlpha,
  useCustomization,
} from '@/shared/customization';
import { formatHostEndpoint, getAuthMeta, getProtocolMeta, usePreviewHosts } from '@/shared/hosts';
import { Compare, Folder, Guard, Host, Routes, Terminal } from '@/shared/icons';
import type { HostProfile, PreviewHost, WorkspaceProps } from '@/shared/types';
import { listSshHosts, isTauriRuntime } from '@/shared/ipc';
import { Action, Options, Rows, Tool } from '@/shared/ui';
import ship from '@/shared/ui/ship.svg';

type InventoryFilter =
  | { kind: 'all' }
  | { kind: 'active' }
  | { kind: 'category'; id: string };

export function Inventory({
  host,
  tabs = [],
  inspectedHostId,
  onInspectHost,
  onNewHost,
  onEditHost,
  onDeleteHost,
  onNavigate,
  onNavigateHost,
  onPick,
}: WorkspaceProps & {
  tabs?: PreviewHost[];
  inspectedHostId?: string;
  onInspectHost?: (id: string) => void;
  onNewHost?: () => void;
  onEditHost?: (host: PreviewHost) => void;
  onDeleteHost?: (host: PreviewHost) => void;
  onNavigateHost?: (page: WorkspaceProps['onNavigate'] extends (id: infer T) => void ? T : never, target: PreviewHost) => void;
  onPick: (h: PreviewHost) => void;
}) {
  const { hosts: allHosts, resetHosts } = usePreviewHosts();
  const { state, getCategoryForHost, getColorForHost } = useCustomization();
  const [q, setQuery] = useState('');
  const [filter, setFilter] = useState<InventoryFilter>({ kind: 'all' });
  const [localInspectedId, setLocalInspectedId] = useState<string>(host.id);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const currentInspectedId = inspectedHostId ?? localInspectedId;
  const setInspected = (id: string) => {
    setConfirmDeleteId(null);
    if (onInspectHost) {
      onInspectHost(id);
    } else {
      setLocalInspectedId(id);
    }
  };

  const tabIdSet = useMemo(() => new Set(tabs.map((t) => t.id)), [tabs]);

  const { allCount, activeCount, categoryCounts } = useMemo(() => {
    const byCategory: Record<string, number> = Object.create(null) as Record<string, number>;
    for (const cat of state.categories) {
      byCategory[cat.id] = 0;
    }
    let active = 0;
    for (const h of allHosts) {
      if (tabIdSet.has(h.id)) active += 1;
      const cat = getCategoryForHost(h);
      byCategory[cat.id] = (Object.hasOwn(byCategory, cat.id) ? byCategory[cat.id] : 0) + 1;
    }
    return {
      allCount: allHosts.length,
      activeCount: active,
      categoryCounts: byCategory,
    };
  }, [allHosts, tabIdSet, state, getCategoryForHost]);

  const activeFilter: InventoryFilter =
    filter.kind !== 'category' || state.categories.some((c) => c.id === filter.id)
      ? filter
      : { kind: 'all' };

  const hosts = useMemo(() => {
    const query = q.trim().toLowerCase();
    return allHosts.filter((h) => {
      const cat = getCategoryForHost(h);
      if (activeFilter.kind === 'active' && !tabIdSet.has(h.id)) return false;
      if (activeFilter.kind === 'category' && cat.id !== activeFilter.id) {
        return false;
      }
      if (!query) return true;
      return [
        h.alias,
        cat.name,
        h.address,
        h.user,
        h.folder ?? '',
        h.proxyJump ?? '',
        getProtocolMeta(h.protocol).label,
        getAuthMeta(h.authMethod).label,
        ...(h.tags ?? []),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [allHosts, q, activeFilter, tabIdSet, getCategoryForHost]);

  const selected = hosts.find((h) => h.id === currentInspectedId) ?? hosts[0] ?? null;
  const selectedCategory = selected ? getCategoryForHost(selected) : null;
  const selectedColor = selected ? getColorForHost(selected) : '#6e727a';
  const selectedProto = selected ? getProtocolMeta(selected.protocol) : null;
  const selectedAuth = selected ? getAuthMeta(selected.authMethod ?? selectedProto?.defaultAuth) : null;
  const isTabOpen = selected ? tabIdSet.has(selected.id) : false;
  const effectiveFirewall =
    selected?.firewallOverride && selected.firewallOverride !== 'inherit'
      ? selected.firewallOverride
      : (selectedCategory?.guardLevel ?? 'open');
  const routeHops = useMemo(() => {
    if (!selected) return [];
    const hops = ['This Mac'];
    if (selected.proxyKind === 'jump' && selected.proxyJump) {
      for (const hop of selected.proxyJump.split(',')) {
        const clean = hop.trim();
        if (clean) hops.push(clean);
      }
    } else if (selected.proxyKind === 'socks5' && selected.proxyHost) {
      hops.push('SOCKS5');
    } else if (selected.proxyKind === 'http' && selected.proxyHost) {
      hops.push('HTTP proxy');
    } else if (selected.proxyKind === 'command' && selected.proxyCommand) {
      hops.push('ProxyCmd');
    } else if (selected.proxyJump) {
      hops.push(selected.proxyJump);
    }
    hops.push(selected.alias);
    return hops;
  }, [selected]);
  const endpointOf = (item: PreviewHost) => formatHostEndpoint(item);

  return (
    <Tool
      title="Host inventory"
      sub="Pre-flight manifest for preview hosts. Add, edit, inspect a route, or open straight into Terminal."
      actions={
        <div className="flex flex-wrap gap-2">
          <Action onClick={() => onNavigate('settings')}>
            <span className="inline-flex items-center gap-1.5">
              <Palette size={13} />
              Customize theme
            </span>
          </Action>
          <Action onClick={() => onNavigate('discovery')}>Import & discover</Action>
          <Action onClick={() => onNavigate('connections')}>Connection types</Action>
        </div>
      }
    >
      <div className="manifest-bar">
        <div className="manifest-filters" role="group" aria-label="Filter hosts by category">
          <button
            type="button"
            className="manifest-filter"
            aria-pressed={activeFilter.kind === 'all'}
            onClick={() => setFilter({ kind: 'all' })}
          >
            <span>All</span>
            <small>{allCount}</small>
          </button>

          {state.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="manifest-filter"
              aria-pressed={activeFilter.kind === 'category' && activeFilter.id === cat.id}
              onClick={() => setFilter({ kind: 'category', id: cat.id })}
            >
              <i className="cat-dot" style={{ background: cat.color }} aria-hidden="true" />
              <span>{cat.name}</span>
              <small>{Object.hasOwn(categoryCounts, cat.id) ? categoryCounts[cat.id] : 0}</small>
            </button>
          ))}

          <button
            type="button"
            className="manifest-filter"
            aria-pressed={activeFilter.kind === 'active'}
            onClick={() => setFilter({ kind: 'active' })}
          >
            <span>Active</span>
            <small>{activeCount}</small>
          </button>
        </div>

        <input
          className="field manifest-search"
          placeholder="Search alias, user, address, or category..."
          aria-label="Search inventory"
          value={q}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && selected) {
              onPick(selected);
            }
          }}
        />
      </div>

      <div className="manifest-deck">
        <div className="manifest-ledger">
          <div className="manifest-ledger-head" aria-hidden="true">
            <span>Host</span>
            <span>Endpoint</span>
            <span className="manifest-col-hide">RTT</span>
            <span className="manifest-col-hide">Guardrail</span>
            <span />
          </div>

          {!hosts.length ? (
            <div className="manifest-empty">
              <span>
                {allHosts.length === 0
                  ? 'No preview hosts yet.'
                  : 'No hosts match the active filter.'}
              </span>
              <div className="flex flex-wrap gap-2">
                {allHosts.length === 0 && (
                  <Action onClick={resetHosts}>
                    <span className="inline-flex items-center gap-1.5">
                      <RotateCcw size={13} />
                      Restore sample hosts
                    </span>
                  </Action>
                )}
                {onNewHost && (
                  <Action onClick={onNewHost}>
                    <span className="inline-flex items-center gap-1.5">
                      <Plus size={13} />
                      New host
                    </span>
                  </Action>
                )}
              </div>
            </div>
          ) : (
            hosts.map((h) => {
              const cat = getCategoryForHost(h);
              const color = getColorForHost(h);
              const proto = getProtocolMeta(h.protocol);
              const rowGuard =
                h.firewallOverride && h.firewallOverride !== 'inherit'
                  ? h.firewallOverride
                  : cat.guardLevel;
              const active = tabIdSet.has(h.id);
              const isSelected = selected?.id === h.id;
              const pct =
                h.latency > 0 ? Math.min(100, Math.max(18, Math.round((h.latency / 45) * 100))) : 0;
              return (
                <div
                  key={h.id}
                  className="manifest-row"
                  data-selected={isSelected}
                  style={{ '--host-color': color } as CSSProperties}
                  onClick={() => setInspected(h.id)}
                  onDoubleClick={() => onPick(h)}
                >
                  <button
                    type="button"
                    className="manifest-row-select"
                    aria-pressed={isSelected}
                    onClick={() => setInspected(h.id)}
                  >
                    <span className="manifest-alias">
                      <Host width={14} height={14} />
                      <span>{h.alias}</span>
                      {proto.id !== 'ssh' && <small className="manifest-proto-badge">{proto.label}</small>}
                      {active && <i className="online" aria-label="Open tab" />}
                    </span>

                    <span className="manifest-endpoint">{endpointOf(h)}</span>

                    <span className="manifest-latency">
                      <span>{h.latency > 0 ? h.latency + 'ms' : 'New'}</span>
                      {h.latency > 0 && (
                        <span className="manifest-meter">
                          <i
                            style={{ width: `${pct}%` }}
                            data-tier={h.latency >= 30 ? 'warm' : 'fast'}
                          />
                        </span>
                      )}
                    </span>

                    <span
                      className="manifest-posture"
                      style={{ color: rowGuard === 'open' ? 'var(--muted)' : color }}
                    >
                      <Guard width={12} height={12} />
                      {guardLevelLabel(rowGuard)}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="manifest-open"
                    onClick={() => onPick(h)}
                    aria-label={'Open ' + h.alias + ' in terminal'}
                  >
                    Open
                    <ArrowRight size={13} />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {selected && selectedCategory && (
          <aside
            className="briefing"
            aria-label="Pre-flight route briefing"
            style={
              {
                '--host-color': selectedColor,
                '--host-glow': hexWithAlpha(selectedColor, 0.16),
                '--host-border': hexWithAlpha(selectedColor, 0.48),
              } as CSSProperties
            }
          >
            <div className="briefing-head">
              <img src={ship} alt="" className="briefing-watermark" />
              <p className="briefing-eyebrow">Route briefing</p>
              <h2 className="briefing-title">
                <Host width={18} height={18} />
                <span>{selected.alias}</span>
              </h2>
              <div className="briefing-tags">
                <span
                  className="env"
                  style={{
                    color: selectedColor,
                    borderColor: hexWithAlpha(selectedColor, 0.45),
                  }}
                >
                  {selectedCategory.name}
                </span>
                {selectedProto && <span className="tag">{selectedProto.label}</span>}
                {selectedProto?.cleartext && <span className="tag manifest-warn-tag">Cleartext</span>}
                <span className="tag">{isTabOpen ? 'Open tab' : 'Preview idle'}</span>
                {selected.tags?.map((tag) => (
                  <span key={tag} className="tag">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="briefing-route" aria-label="Preview connection route">
              {routeHops.map((hop, index) => (
                <div key={hop + index} className="contents">
                  {index > 0 && <span className="briefing-wire" />}
                  <span
                    className="briefing-hop"
                    data-target={index === routeHops.length - 1 ? 'true' : undefined}
                  >
                    {hop}
                  </span>
                </div>
              ))}
            </div>

            <dl className="briefing-meta">
              <div>
                <dt>Endpoint</dt>
                <dd>{endpointOf(selected)}</dd>
              </div>
              {selected.folder && (
                <div>
                  <dt>Folder</dt>
                  <dd>{selected.folder}</dd>
                </div>
              )}
              <div>
                <dt>Auth method</dt>
                <dd>
                  {selectedAuth?.short ?? 'SSH Key'}
                  {selected.identityRef ? ' · ' + selected.identityRef : ''}
                </dd>
              </div>
              <div>
                <dt>Preview RTT</dt>
                <dd>{selected.latency > 0 ? selected.latency + ' ms' : 'Not probed'}</dd>
              </div>
              {selectedProto &&
                (selectedProto.id === 'ssh' ||
                  selectedProto.id === 'mosh' ||
                  selectedProto.id === 'sftp' ||
                  selectedProto.id === 'scp') && (
                  <div>
                    <dt>Key policy</dt>
                    <dd>
                      {selected.keyIsolation === false ? 'Shared agent' : 'Strict 1:1'}
                      {selected.agentForwarding ? ' · Fwd ON' : ''}
                    </dd>
                  </div>
                )}
              {selectedProto?.id === 'serial' && (
                <div>
                  <dt>Serial line</dt>
                  <dd>
                    {selected.serialBaud ?? 115200} bps · {selected.serialDataBits ?? '8N1'}
                  </dd>
                </div>
              )}
              <div>
                <dt>Guardrail</dt>
                <dd>
                  {guardLevelDescription(effectiveFirewall)}
                  {selected.deadmanSec === 0 ? '' : ' · ' + (selected.deadmanSec ?? 60) + 's DMS'}
                </dd>
              </div>
            </dl>

            <div className="briefing-cta">
              <button type="button" className="briefing-primary" onClick={() => onPick(selected)}>
                <Terminal width={15} height={15} />
                <span>{isTabOpen ? 'Resume terminal tab' : 'Open terminal'}</span>
              </button>

              <div className="briefing-shortcuts">
                <button
                  type="button"
                  onClick={() =>
                    onNavigateHost ? onNavigateHost('files', selected) : onNavigate('files')
                  }
                >
                  <Folder width={14} height={14} />
                  Files
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigateHost ? onNavigateHost('topology', selected) : onNavigate('topology')
                  }
                >
                  <Routes width={14} height={14} />
                  Topology
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigateHost ? onNavigateHost('drift', selected) : onNavigate('drift')
                  }
                >
                  <Compare width={14} height={14} />
                  Drift diff
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigateHost
                      ? onNavigateHost('guardrails', selected)
                      : onNavigate('guardrails')
                  }
                >
                  <Guard width={14} height={14} />
                  Guardrails
                </button>
              </div>

              {(onEditHost || onDeleteHost) && (
                <div className="briefing-manage">
                  {onEditHost && confirmDeleteId !== selected.id && (
                    <button type="button" onClick={() => onEditHost(selected)}>
                      <Pencil size={13} />
                      Edit
                    </button>
                  )}
                  {onDeleteHost &&
                    (confirmDeleteId === selected.id ? (
                      <>
                        <button type="button" onClick={() => setConfirmDeleteId(null)}>
                          Cancel
                        </button>
                        <button
                          type="button"
                          data-danger="true"
                          onClick={() => {
                            onDeleteHost(selected);
                            setConfirmDeleteId(null);
                          }}
                        >
                          <Trash2 size={13} />
                          Confirm delete
                        </button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setConfirmDeleteId(selected.id)}>
                        <Trash2 size={13} />
                        Delete
                      </button>
                    ))}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </Tool>
  );
}

export function Discovery({ onNavigate }: WorkspaceProps) {
  const [profiles, set] = useState<HostProfile[] | null>(null);
  const [error, failed] = useState(false);
  const [loading, wait] = useState(false);
  const [query, search] = useState('');
  async function read() {
    wait(true);
    failed(false);
    try {
      set(await listSshHosts());
    } catch {
      failed(true);
      set(null);
    } finally {
      wait(false);
    }
  }
  const list = profiles?.filter((h) =>
    [h.alias, h.hostname].some((v) => v.toLowerCase().includes(query.toLowerCase())),
  );
  return (
    <Tool title="Import & discover" sub="Local profiles stay separate from the demo workspace.">
      <h2>OpenSSH</h2>
      <p>Read ~/.ssh/config locally. Includes and wildcard rules are skipped in this build.</p>
      <div className="my-4 flex flex-wrap gap-3">
        <button className="primary-button" disabled={!isTauriRuntime() || loading} onClick={read}>
          {loading ? 'Reading…' : profiles ? 'Reload profiles' : 'Read local profiles'}
        </button>
        {profiles && (
          <input
            className="field"
            aria-label="Filter local profiles"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Filter local profiles"
          />
        )}
      </div>
      {!isTauriRuntime() && <p>Local profiles are available in the desktop app.</p>}
      {error && <p role="alert">Could not read the local SSH configuration.</p>}
      {list &&
        (list.length ? (
          <Rows
            head={['Alias', 'Address', 'Port', 'Environment', 'Jump host']}
            rows={list.map((h) => [
              h.alias,
              h.hostname,
              h.port,
              h.environment,
              h.proxyJump ?? 'Direct',
            ])}
          />
        ) : (
          <p>No matching profiles</p>
        ))}
      <h2>Other sources</h2>
      <Options
        rows={[
          ['Cloud inventory', 'Auto-sync and provisioning planned'],
          [
            'Kubernetes & Docker',
            <Action onClick={() => onNavigate('connections')}>See providers</Action>,
          ],
          ['Vault backup', <Action onClick={() => onNavigate('vault')}>Backup options</Action>],
        ]}
      />
    </Tool>
  );
}
