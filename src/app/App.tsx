import { useCallback, useEffect, useRef, useState } from 'react';
import { PanelLeft } from 'lucide-react';
import { Terminal, Close, Sail } from '@/shared/icons';
import { HostSidebar } from '@/features/hosts';
import { TerminalPane } from '@/features/terminal';
import { demoHosts } from '@/shared/preview';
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

export default function App() {
  const [page, setPage] = useState<NavSectionId>('terminal');
  const [collapsed, collapse] = useState(narrow.matches);
  const [explore, showHosts] = useState(!narrow.matches);
  const [overlay, setOverlay] = useState<'menu' | 'inspector' | 'hosts' | 'search' | 'new' | null>(
    null,
  );
  const [unlocked, setUnlocked] = useState(false);
  const [hidden, hide] = useState(false);
  const [host, select] = useState(demoHosts[0]);
  const [tabs, setTabs] = useState([demoHosts[0], demoHosts[4]]);
  const tabStrip = useRef<HTMLDivElement>(null);
  const navigate = useCallback((id: NavSectionId) => {
    setPage(id);
    setOverlay(null);
  }, []);
  function pick(h: PreviewHost) {
    select(h);
    setTabs((current) => (current.includes(h) ? current : [...current, h]));
    navigate('terminal');
  }
  function close(h: PreviewHost) {
    const next = tabs.filter((item) => item !== h);
    setTabs(next);
    if (h === host && next.length) select(next[next.length - 1]);
  }
  const privacy = () => {
    setOverlay(null);
    hide(true);
  };
  useEffect(() => {
    tabStrip.current
      ?.querySelector('[data-active=true]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [host, page, tabs, collapsed, explore]);
  useEffect(() => {
    const resize = () => {
      collapse(narrow.matches);
      showHosts(!narrow.matches);
      setOverlay(null);
    };
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOverlay(null);
        return;
      }
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.repeat) return;
      const key = e.key.toLowerCase();
      if (e.shiftKey && key === 'b') {
        hide((v) => !v);
        setOverlay(null);
      } else if (e.shiftKey && key === 'l') {
        setUnlocked(false);
        setOverlay(null);
        hide(false);
      } else if (hidden || !unlocked) return;
      else if (key === 'k') setOverlay((v) => (v === 'search' ? null : 'search'));
      else if (key === '1') navigate('terminal');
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
  return (
    <>
      <div className="app" hidden={hidden} inert={hidden || palette}>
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
            newSession={() => setOverlay('new')}
          />
          {page === 'terminal' ? (
            <div className="session-layout">
              {explore && (
                <aside className="explorer">
                  <HostSidebar host={host} onNavigate={navigate} onPick={pick} tabs={tabs} />
                </aside>
              )}
              <div className="session-content">
                <div className="tabs">
                  <IconButton
                    title="Toggle host list"
                    aria-pressed={explore || overlay === 'hosts'}
                    onClick={() => (narrow.matches ? setOverlay('hosts') : showHosts(!explore))}
                  >
                    <PanelLeft strokeWidth={1.85} />
                  </IconButton>
                  <div ref={tabStrip} className="tab-scroll">
                    {tabs.map((h) => (
                      <div className="session-tab" key={h.id} data-active={host === h}>
                        <button onClick={() => pick(h)} aria-pressed={host === h}>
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
                    other={tabs.find((t) => t !== host)}
                    onNavigate={navigate}
                  />
                ) : (
                  <div className="empty">
                    <Sail width={47} height={47} />
                    <h1>Choose a host</h1>
                    <p>
                      Select a host to preview a terminal session. No connection will be opened.
                    </p>
                    <button className="action" onClick={() => setOverlay('new')}>
                      Select host
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="canvas" key={page}>
              <Workspace page={page} host={host} onNavigate={navigate} onPick={pick} />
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
            <HostSidebar host={host} onNavigate={navigate} onPick={pick} tabs={tabs} />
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
          close={() => setOverlay(null)}
        />
      )}
    </>
  );
}
