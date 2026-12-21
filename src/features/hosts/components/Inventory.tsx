import { ArrowRight, Palette } from 'lucide-react';
import { type CSSProperties, useMemo, useState } from 'react';
import {
  guardLevelDescription,
  guardLevelLabel,
  hexWithAlpha,
  useCustomization,
} from '@/shared/customization';
import { Compare, Folder, Guard, Host, Routes, Terminal } from '@/shared/icons';
import { demoHosts } from '@/shared/preview';
import type { HostProfile, PreviewHost, WorkspaceProps } from '@/shared/types';
import { listSshHosts, isTauriRuntime } from '@/shared/ipc';
import { Action, Options, Rows, Tool } from '@/shared/ui';
import ship from '@/shared/ui/ship.svg';

type FilterId = 'all' | 'active' | string;

export function Inventory({
  host,
  tabs = [],
  onNavigate,
  onPick,
}: WorkspaceProps & { tabs?: PreviewHost[]; onPick: (h: PreviewHost) => void }) {
  const { state, getCategoryForHost, getColorForHost } = useCustomization();
  const [q, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterId>('all');
  const [inspectedId, setInspectedId] = useState<string>(host.id);

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      all: demoHosts.length,
      active: tabs.length,
    };
    for (const cat of state.categories) {
      map[cat.id] = 0;
    }
    for (const h of demoHosts) {
      const cat = getCategoryForHost(h);
      map[cat.id] = (map[cat.id] ?? 0) + 1;
    }
    return map;
  }, [tabs, state, getCategoryForHost]);

  const activeFilter: FilterId =
    filter === 'all' || filter === 'active' || state.categories.some((c) => c.id === filter)
      ? filter
      : 'all';

  const hosts = useMemo(() => {
    const query = q.trim().toLowerCase();
    return demoHosts.filter((h) => {
      const cat = getCategoryForHost(h);
      if (activeFilter === 'active' && !tabs.includes(h)) return false;
      if (activeFilter !== 'all' && activeFilter !== 'active' && cat.id !== activeFilter) {
        return false;
      }
      if (!query) return true;
      return [h.alias, cat.name, h.address, h.user].join(' ').toLowerCase().includes(query);
    });
  }, [q, activeFilter, tabs, getCategoryForHost]);

  const selected = hosts.find((h) => h.id === inspectedId) ?? hosts[0] ?? host;
  const selectedCategory = getCategoryForHost(selected);
  const selectedColor = getColorForHost(selected);
  const isTabOpen = tabs.includes(selected);
  const usesBastion = selectedCategory.guardLevel === 'strict';

  return (
    <Tool
      title="Host inventory"
      sub="Pre-flight manifest for preview hosts. Inspect a route or open straight into Terminal."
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
            aria-pressed={activeFilter === 'all'}
            onClick={() => setFilter('all')}
          >
            <span>All</span>
            <small>{counts.all}</small>
          </button>

          {state.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="manifest-filter"
              aria-pressed={activeFilter === cat.id}
              onClick={() => setFilter(cat.id)}
            >
              <i className="cat-dot" style={{ background: cat.color }} aria-hidden="true" />
              <span>{cat.name}</span>
              <small>{counts[cat.id] ?? 0}</small>
            </button>
          ))}

          <button
            type="button"
            className="manifest-filter"
            aria-pressed={activeFilter === 'active'}
            onClick={() => setFilter('active')}
          >
            <span>Active</span>
            <small>{counts.active}</small>
          </button>
        </div>

        <input
          className="field manifest-search"
          placeholder="Search alias, user, address, or category..."
          aria-label="Search inventory"
          value={q}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && hosts.length > 0) {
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
            <p className="p-5 text-xs text-muted">No hosts match the active filter.</p>
          ) : (
            hosts.map((h) => {
              const cat = getCategoryForHost(h);
              const color = getColorForHost(h);
              const active = tabs.includes(h);
              const isSelected = h.id === selected.id;
              const pct = Math.min(100, Math.max(18, Math.round((h.latency / 45) * 100)));
              return (
                <div
                  key={h.id}
                  className="manifest-row"
                  data-selected={isSelected}
                  style={{ '--host-color': color } as CSSProperties}
                  onClick={() => setInspectedId(h.id)}
                  onDoubleClick={() => onPick(h)}
                >
                  <button
                    type="button"
                    className="manifest-row-select"
                    aria-pressed={isSelected}
                    onClick={() => setInspectedId(h.id)}
                  >
                    <span className="manifest-alias">
                      <Host width={14} height={14} />
                      <span>{h.alias}</span>
                      {active && <i className="online" aria-label="Open tab" />}
                    </span>

                    <span className="manifest-endpoint">
                      {h.user}@{h.address}
                    </span>

                    <span className="manifest-latency">
                      <span>{h.latency}ms</span>
                      <span className="manifest-meter">
                        <i
                          style={{ width: `${pct}%` }}
                          data-tier={h.latency >= 30 ? 'warm' : 'fast'}
                        />
                      </span>
                    </span>

                    <span
                      className="manifest-posture"
                      style={{ color: cat.guardLevel === 'open' ? 'var(--muted)' : color }}
                    >
                      <Guard width={12} height={12} />
                      {guardLevelLabel(cat.guardLevel)}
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
              <span className="tag">{isTabOpen ? 'Open tab' : 'Preview idle'}</span>
            </div>
          </div>

          <div className="briefing-route" aria-label="Preview connection route">
            <span className="briefing-hop">This Mac</span>
            <span className="briefing-wire" />
            {usesBastion && (
              <>
                <span className="briefing-hop">bastion</span>
                <span className="briefing-wire" />
              </>
            )}
            <span className="briefing-hop" data-target="true">
              {selected.alias}
            </span>
          </div>

          <dl className="briefing-meta">
            <div>
              <dt>Address</dt>
              <dd>{selected.address}</dd>
            </div>
            <div>
              <dt>Account</dt>
              <dd>{selected.user}</dd>
            </div>
            <div>
              <dt>Preview RTT</dt>
              <dd>{selected.latency} ms</dd>
            </div>
            <div>
              <dt>Key policy</dt>
              <dd>Strict 1:1</dd>
            </div>
            <div>
              <dt>Guardrail</dt>
              <dd>{guardLevelDescription(selectedCategory.guardLevel)}</dd>
            </div>
          </dl>

          <div className="briefing-cta">
            <button type="button" className="briefing-primary" onClick={() => onPick(selected)}>
              <Terminal width={15} height={15} />
              <span>{isTabOpen ? 'Resume terminal tab' : 'Open terminal'}</span>
            </button>

            <div className="briefing-shortcuts">
              <button type="button" onClick={() => onNavigate('files')}>
                <Folder width={14} height={14} />
                Files
              </button>
              <button type="button" onClick={() => onNavigate('topology')}>
                <Routes width={14} height={14} />
                Topology
              </button>
              <button type="button" onClick={() => onNavigate('drift')}>
                <Compare width={14} height={14} />
                Drift diff
              </button>
              <button type="button" onClick={() => onNavigate('guardrails')}>
                <Guard width={14} height={14} />
                Guardrails
              </button>
            </div>
          </div>
        </aside>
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
