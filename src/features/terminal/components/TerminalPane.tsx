import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { Terminal } from '@xterm/xterm';
import { useEffect, useRef } from 'react';
import type { HostProfile } from '@/shared/types';

interface TerminalPaneProps {
  selectedHost: HostProfile | null;
  redactMode: boolean;
}

export function TerminalPane({ selectedHost, redactMode }: TerminalPaneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const terminalRef = useRef<Terminal | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const term = new Terminal({
      cursorBlink: true,
      fontFamily: '"JetBrains Mono", "SF Mono", ui-monospace, Menlo, monospace',
      fontSize: 13,
      lineHeight: 1.35,
      theme: {
        background: '#020617',
        foreground: '#e2e8f0',
        cursor: '#2dd4bf',
        selectionBackground: 'rgba(45, 212, 191, 0.25)',
      },
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.loadAddon(new WebLinksAddon());
    term.open(el);
    fitAddon.fit();

    term.writeln(
      '\x1b[36mtiphys v0.1.0\x1b[0m  a terminal cockpit built in rust because my servers deserve better.',
    );
    term.writeln(
      '\x1b[90mSSH transport (russh + russh-sftp) and Smart Output Lens attach to this pane.\x1b[0m',
    );
    term.writeln(
      '\x1b[90mUse Guardrails and Time Machine to exercise the live Rust core IPC right now.\x1b[0m\r\n',
    );

    const handleResize = () => fitAddon.fit();
    window.addEventListener('resize', handleResize);
    terminalRef.current = term;

    return () => {
      window.removeEventListener('resize', handleResize);
      term.dispose();
      terminalRef.current = null;
    };
  }, []);

  useEffect(() => {
    const term = terminalRef.current;
    if (!term || !selectedHost) return;
    term.writeln(
      `\x1b[32m>\x1b[0m selected host \x1b[1m${selectedHost.alias}\x1b[0m (${selectedHost.hostname}:${selectedHost.port}) [${selectedHost.environment}]`,
    );
  }, [selectedHost]);

  return (
    <div className="relative flex h-full flex-col bg-slate-950">
      <div
        ref={containerRef}
        className={`h-full w-full transition ${redactMode ? 'blur-[2px] brightness-90' : ''}`}
      />
      {redactMode ? (
        <div className="pointer-events-none absolute right-4 bottom-4 rounded-md border border-amber-500/40 bg-amber-950/90 px-3 py-1.5 text-xs font-medium text-amber-200">
          Share-screen redaction active (Cmd/Ctrl+Shift+B to toggle)
        </div>
      ) : null}
    </div>
  );
}
