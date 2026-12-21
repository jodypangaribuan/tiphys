import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  EyeOff,
  Plus,
  X,
  ShieldCheck,
  SquareTerminal,
  RadioTower,
  Keyboard,
  PanelsTopLeft,
  CircleHelp,
} from 'lucide-react';
import { HostSidebar } from '@/features/hosts';
import { TerminalPane } from '@/features/terminal';
import { demoHosts } from '@/shared/preview';
import { IconButton } from '@/shared/ui';
import type { NavSectionId, PreviewHost } from '@/shared/types';
import { areas, pages, ids } from './navigation';
import { Palette } from './Palette';
import { TopBar } from './TopBar';
import { Inspector } from './Inspector';
import { Workspace } from './Workspace';

const compact = window.matchMedia('(max-width: 799px)');
const wide = window.matchMedia('(min-width: 1120px)');

export default function App() {
  const [page, setPage] = useState<NavSectionId>('terminal');
  const [left, setLeft] = useState(!compact.matches);
  const [right, setRight] = useState(wide.matches);
  const [hidden, hide] = useState(false);
  const [palette, search] = useState(false);
  const [host, select] = useState(demoHosts[0]);
  const [tabs, setTabs] = useState([demoHosts[0], demoHosts[4]]);
  const [area, title] = pages[page];
  const tabStrip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    tabStrip.current
      ?.querySelector('[data-active=true]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [host, page, tabs, left, right]);
  const navigate = useCallback((id: NavSectionId) => {
    setPage(id);
    search(false);
    if (compact.matches) setLeft(false);
    if (!wide.matches) setRight(false);
  }, []);
  function pick(h: PreviewHost) {
    select(h);
    setTabs((current) => (current.includes(h) ? current : [...current, h]));
    navigate('terminal');
  }
  function close(h: PreviewHost) {
    const next = tabs.filter((item) => item !== h);
    if (!next.length) {
      navigate('inventory');
      setTabs([]);
      return;
    }
    setTabs(next);
    if (h === host) select(next.at(-1) ?? demoHosts[0]);
  }
  useEffect(() => {
    const resize = () => {
      setLeft(!compact.matches);
      setRight(wide.matches);
    };
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        search(false);
        if (compact.matches) setLeft(false);
        if (!wide.matches) setRight(false);
      }
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.repeat) return;
      const key = e.key.toLowerCase();
      if (e.shiftKey && key === 'b') {
        hide((v) => !v);
        search(false);
      } else if (hidden) return;
      else if (key === 'k') search((v) => !v);
      else if (key === '1' && tabs.length) navigate('terminal');
      else if (key === '2') navigate('files');
      else if (key === '3') navigate('guardrails');
      else if (key === '4') navigate('time-machine');
      else return;
      e.preventDefault();
    };
    compact.addEventListener('change', resize);
    wide.addEventListener('change', resize);
    window.addEventListener('keydown', keys);
    return () => {
      compact.removeEventListener('change', resize);
      wide.removeEventListener('change', resize);
      window.removeEventListener('keydown', keys);
    };
  }, [hidden, navigate, tabs.length]);
  const openPage = (id: NavSectionId) => {
    if (id === 'terminal' && !tabs.length) pick(host);
    else navigate(id);
  };
  return (
    <>
      <div className="app" hidden={hidden} inert={hidden || palette}>
        <TopBar
          left={left}
          right={right}
          toggleLeft={() => {
            setLeft(!left);
            if (compact.matches) setRight(false);
          }}
          toggleRight={() => {
            setRight(!right);
            if (compact.matches) setLeft(false);
          }}
          search={() => search(true)}
          privacy={() => hide(true)}
          inventory={() => navigate('inventory')}
          radar={() => navigate('radar')}
        />
        <div className="desk">
          <nav aria-label="Work areas" className="rail">
            {areas.map(([label, Icon]) => (
              <button
                key={label}
                aria-label={label}
                title={label}
                aria-current={area === label ? 'page' : undefined}
                onClick={() => {
                  const dest = ids.find((id) => pages[id][0] === label);
                  if (!dest) return;
                  if (compact.matches && area === label) {
                    setRight(false);
                    setLeft(!left);
                    return;
                  }
                  openPage(dest);
                  setLeft(true);
                }}
              >
                <Icon size={20} />
              </button>
            ))}
            <button title="Find a tool" aria-label="Find a tool" onClick={() => search(true)}>
              <CircleHelp size={20} />
            </button>
          </nav>
          {left && (
            <>
              <button
                className="veil left-veil"
                aria-label="Dismiss sidebar"
                onClick={() => setLeft(false)}
              />
              <aside className="explorer">
                {area === 'Hosts' ? (
                  <HostSidebar host={host} onNavigate={navigate} onPick={pick} tabs={tabs} />
                ) : (
                  <>
                    <div className="explorer-title">{area}</div>
                    <div className="section-links">
                      {ids
                        .filter((id) => pages[id][0] === area)
                        .map((id) => (
                          <button
                            key={id}
                            aria-current={id === page ? 'page' : undefined}
                            onClick={() => navigate(id)}
                          >
                            {pages[id][1]}
                            <ChevronRight size={14} />
                          </button>
                        ))}
                    </div>
                    <button className="back" onClick={() => openPage('terminal')}>
                      <SquareTerminal size={15} />
                      Back to terminal
                    </button>
                  </>
                )}
              </aside>
            </>
          )}
          <main>
            <div className="tabs tab-height">
              <div ref={tabStrip} className="tab-scroll">
                {tabs.map((h) => (
                  <div
                    className="session-tab"
                    key={h.id}
                    data-active={page === 'terminal' && host === h}
                  >
                    <button
                      onClick={() => pick(h)}
                      aria-pressed={page === 'terminal' && host === h}
                    >
                      <i className="online" />
                      {h.alias}
                    </button>
                    <IconButton title={'Close ' + h.alias} onClick={() => close(h)}>
                      <X />
                    </IconButton>
                  </div>
                ))}
                {page !== 'terminal' && (
                  <div className="session-tab" data-active="true">
                    <span>{title}</span>
                    <IconButton title="Return to terminal" onClick={() => openPage('terminal')}>
                      <X />
                    </IconButton>
                  </div>
                )}
              </div>
              <IconButton title="Open preview session" onClick={() => search(true)}>
                <Plus />
              </IconButton>
            </div>
            {page === 'terminal' ? (
              <TerminalPane
                host={host}
                other={tabs.find((t) => t !== host)}
                onNavigate={navigate}
              />
            ) : (
              <div className="canvas" key={page}>
                <Workspace page={page} host={host} onNavigate={navigate} onPick={pick} />
              </div>
            )}
          </main>
          {right && (
            <>
              <button
                className="veil right-veil"
                aria-label="Dismiss inspector"
                onClick={() => setRight(false)}
              />
              <Inspector host={host} onNavigate={navigate} close={() => setRight(false)} />
            </>
          )}
        </div>
        <footer>
          <span className="text-accent">
            <PanelsTopLeft />
            Preview only
          </span>
          <span>No live connection</span>
          <button onClick={() => navigate('topology')}>
            <RadioTower />
            SSH
          </button>
          <button onClick={() => navigate('guardrails')}>
            <ShieldCheck />
            Guardrails
          </button>
          <button className="ml-auto" onClick={() => navigate('sessions')}>
            zsh
          </button>
          <span>UTF-8</span>
          <button onClick={() => navigate('settings')}>
            <Keyboard />
            Shortcuts
          </button>
        </footer>
      </div>
      {hidden && (
        <div className="grid h-dvh place-content-center justify-items-center gap-4">
          <EyeOff size={24} />
          Workspace hidden
          <button autoFocus className="primary-button" onClick={() => hide(false)}>
            Show workspace
          </button>
        </div>
      )}
      {palette && !hidden && (
        <Palette onPick={pick} onOpen={openPage} close={() => search(false)} />
      )}
    </>
  );
}
