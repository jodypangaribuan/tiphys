import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanelLeft } from 'lucide-react';
import { Terminal, Close, Sail } from '@/shared/icons';
import { HostFormDialog, HostSidebar } from '@/features/hosts';
import { TerminalPane } from '@/features/terminal';
import { usePreviewHosts } from '@/shared/hosts';
import { IconButton } from '@/shared/ui';
import type { NavSectionId, PreviewHost } from '@/shared/types';
import { Login } from './Login';
import { Palette } from './Palette';
import { Privacy } from './Privacy';
import { TopBar } from './TopBar';
import { Sidebar } from './Sidebar';
import { Inspector } from './Inspector';
import { Workspace } from './Workspace';

const compact = window.matchMedia('(max-width: 799px)');
const narrow = window.matchMedia('(max-width: 1099px)');

const EMPTY_HOST: PreviewHost = {
  id: 'no-host',
  alias: 'No host selected',
  address: '0.0.0.0',
  group: 'Development',
  user: 'deploy',
  latency: 0,
};

type HostModalState = { mode: 'create' } | { mode: 'edit'; host: PreviewHost } | null;

export default function App() {
  const { hosts, removeHost } = usePreviewHosts();
  const [page, setPage] = useState<NavSectionId>('inventory');
  const [collapsed, collapse] = useState(narrow.matches);
  const [overlay, setOverlay] = useState<'menu' | 'inspector' | 'hosts' | 'search' | 'new' | null>(
    null,
  );
  const [hostModal, setHostModal] = useState<HostModalState>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [hidden, hide] = useState(false);
  const [hostId, setHostId] = useState<string>(() => hosts[0]?.id ?? '');
  const [inspectedHostId, setInspectedHostId] = useState<string>(() => hosts[0]?.id ?? '');
  const [toolHostId, setToolHostId] = useState<string | null>(null);
  const [tabIds, setTabIds] = useState<string[]>(() =>
    [hosts[0]?.id, hosts[4]?.id].filter((id): id is string => Boolean(id)),
  );
  const tabStrip = useRef<HTMLDivElement>(null);

  const tabs = useMemo(
    () =>
      tabIds
        .map((id) => hosts.find((h) => h.id === id))
        .filter((h): h is PreviewHost => Boolean(h)),
    [hosts, tabIds],
  );
  const host = hosts.find((h) => h.id === hostId) ?? tabs[0] ?? hosts[0] ?? EMPTY_HOST;
  const toolHost = toolHostId ? (hosts.find((h) => h.id === toolHostId) ?? host) : host;

  const navigate = useCallback((id: NavSectionId) => {
    setPage(id);
    setToolHostId(null);
    setOverlay(null);
  }, []);
  const navigateForHost = useCallback((id: NavSectionId, target: PreviewHost) => {
    setPage(id);
    setInspectedHostId(target.id);
    setToolHostId(target.id);
    setOverlay(null);
  }, []);
  function pick(h: PreviewHost) {
    setHostId(h.id);
    setInspectedHostId(h.id);
    setToolHostId(null);
    setTabIds((current) => (current.includes(h.id) ? current : [...current, h.id]));
    navigate('terminal');
  }
  function close(h: PreviewHost) {
    const next = tabIds.filter((id) => id !== h.id);
    setTabIds(next);
    if (h.id === host.id && next.length) setHostId(next[next.length - 1]);
  }
  function openCreateHost() {
    setOverlay(null);
    setHostModal({ mode: 'create' });
  }
  function handleDeleteHost(target: PreviewHost) {
    removeHost(target.id);
    const remaining = hosts.filter((h) => h.id !== target.id);
    const nextTabs = tabIds.filter((id) => id !== target.id);
    setTabIds(nextTabs);
    if (hostId === target.id) {
      setHostId(nextTabs[nextTabs.length - 1] ?? remaining[0]?.id ?? '');
    }
    if (inspectedHostId === target.id) {
      setInspectedHostId(remaining[0]?.id ?? '');
    }
    if (toolHostId === target.id) {
      setToolHostId(null);
    }
  }
  const privacy = () => {
    setOverlay(null);
    setHostModal(null);
    hide(true);
  };
  useEffect(() => {
    tabStrip.current
      ?.querySelector('[data-active=true]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [host.id, page, tabs, collapsed]);
  useEffect(() => {
    const resize = () => {
      collapse(narrow.matches);
      setOverlay(null);
    };
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHostModal(null);
        setOverlay(null);
        return;
      }
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.repeat) return;
      const key = e.key.toLowerCase();
      if (e.shiftKey && key === 'l') {
        if (!unlocked) return;
        setUnlocked(false);
        setOverlay(null);
        setHostModal(null);
        hide(false);
        e.preventDefault();
        return;
      }
      if (!unlocked) return;
      if (e.shiftKey && key === 'b') {
        hide((v) => !v);
        setOverlay(null);
        setHostModal(null);
      } else if (hidden) return;
      else if (key === 'k') {
        setHostModal(null);
        setOverlay((v) => (v === 'search' ? null : 'search'));
      } else if (key === '1') navigate('terminal');
      else if (key === '2') navigate('files');
      else if (key === '3') navigate('guardrails');
      else if (key === '4') navigate('time-machine');
      else return;
      e.preventDefault();
    };
    compact.addEventListener('change', resize);
    narrow.addEventListener('change', resize);
    window.addEventListener('keydown', keys);
    return () => {
      compact.removeEventListener('change', resize);
      narrow.removeEventListener('change', resize);
      window.removeEventListener('keydown', keys);
    };
  }, [hidden, navigate, unlocked]);
  if (!unlocked) {
    return <Login onEnter={() => setUnlocked(true)} />;
  }
  const palette = overlay === 'search' || overlay === 'new';
  const modal = overlay === 'inspector' || overlay === 'hosts' || overlay === 'menu';
  const blockingDialog = palette || hostModal !== null;
  const isInventory = page === 'inventory';
  return (
    <>
      <div className="app" hidden={hidden} inert={hidden || blockingDialog}>
        {modal && (
          <button
            autoFocus
            aria-label="Close panel"
            className="veil"
            onClick={() => setOverlay(null)}
          />
        )}
        <Sidebar
          page={page}
          navigate={navigate}
          privacy={privacy}
          lock={() => {
            setOverlay(null);
            setHostModal(null);
            setUnlocked(false);
          }}
          search={() => setOverlay('search')}
          inactive={modal}
          collapsed={collapsed}
          toggle={() => collapse(!collapsed)}
        />
        <main inert={modal}>
          <TopBar
            page={page}
            navigate={navigate}
            toggleMenu={() => setOverlay('menu')}
            inspecting={overlay === 'inspector'}
            toggleInspector={() => setOverlay('inspector')}
            primaryLabel={isInventory ? 'New host' : 'New session'}
            onPrimaryAction={isInventory ? openCreateHost : () => setOverlay('new')}
          />
          {page === 'terminal' ? (
            <div className="session-layout">
              <div className="session-content">
                <div className="tabs">
                  <IconButton
                    title="Browse hosts"
                    aria-pressed={overlay === 'hosts'}
                    onClick={() => setOverlay('hosts')}
                  >
                    <PanelLeft strokeWidth={1.85} />
                  </IconButton>
                  <div ref={tabStrip} className="tab-scroll">
                    {tabs.map((h) => (
                      <div className="session-tab" key={h.id} data-active={host.id === h.id}>
                        <button onClick={() => pick(h)} aria-pressed={host.id === h.id}>
                          <Terminal width={15} height={15} />
                          {h.alias}
                        </button>
                        <IconButton title={'Close ' + h.alias} onClick={() => close(h)}>
                          <Close />
                        </IconButton>
                      </div>
                    ))}
                  </div>
                  <span className="demo-label">Preview only</span>
                </div>
                {tabs.length ? (
                  <TerminalPane
                    host={host}
                    other={tabs.find((t) => t.id !== host.id)}
                    onNavigate={navigate}
                  />
                ) : (
                  <div className="empty">
                    <Sail width={47} height={47} />
                    <h1>Choose a host</h1>
                    <p>
                      Open Host inventory to pick a server and launch a terminal preview. No
                      connection will be opened.
                    </p>
                    <button className="action" onClick={() => navigate('inventory')}>
                      Open host inventory
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="canvas" key={page}>
              <Workspace
                page={page}
                host={toolHost}
                tabs={tabs}
                inspectedHostId={inspectedHostId}
                onInspectHost={setInspectedHostId}
                onNewHost={openCreateHost}
                onEditHost={(target) => setHostModal({ mode: 'edit', host: target })}
                onDeleteHost={handleDeleteHost}
                onNavigate={navigate}
                onNavigateHost={navigateForHost}
                onPick={pick}
              />
            </div>
          )}
        </main>
        {overlay === 'menu' && (
          <div className="sheet">
            <Sidebar
              page={page}
              navigate={navigate}
              privacy={privacy}
              lock={() => {
                setOverlay(null);
                setHostModal(null);
                setUnlocked(false);
              }}
              search={() => setOverlay('search')}
              collapsed={false}
              toggle={() => setOverlay(null)}
            />
          </div>
        )}
        {overlay === 'hosts' && (
          <aside className="explorer sheet">
            <HostSidebar
              host={host}
              onNavigate={navigate}
              onPick={pick}
              onNewHost={openCreateHost}
              tabs={tabs}
            />
          </aside>
        )}
        {overlay === 'inspector' && (
          <Inspector host={host} onNavigate={navigate} close={() => setOverlay(null)} />
        )}
      </div>
      {hidden && <Privacy restore={() => hide(false)} />}
      {palette && !hidden && (
        <Palette
          sessionsOnly={overlay === 'new'}
          onPick={pick}
          onOpen={navigate}
          onNewHost={openCreateHost}
          close={() => setOverlay(null)}
        />
      )}
      {hostModal && !hidden && (
        <HostFormDialog
          initialHost={hostModal.mode === 'edit' ? hostModal.host : null}
          onClose={() => setHostModal(null)}
          onSaved={(saved, mode) => {
            setHostModal(null);
            setInspectedHostId(saved.id);
            if (mode === 'create') {
              setPage('inventory');
            }
          }}
        />
      )}
    </>
  );
}
