import { Eye, EyeOff, RefreshCw, ShieldCheck } from 'lucide-react';
import type { HostProfile } from '@/shared/types';

interface TopBarProps {
  selectedHost: HostProfile | null;
  redactMode: boolean;
  onToggleRedact: () => void;
  onReloadHosts: () => void;
}

export function TopBar({
  selectedHost,
  redactMode,
  onToggleRedact,
  onReloadHosts,
}: TopBarProps) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-800/80 bg-slate-950/90 px-4">
      <div className="flex items-center gap-3">
        <span className="font-mono text-xs text-slate-300">
          {selectedHost ? `${selectedHost.alias} (${selectedHost.hostname})` : 'no host selected'}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-teal-500/30 bg-teal-500/10 px-2 py-0.5 text-[10px] font-medium text-teal-300">
          <ShieldCheck className="h-3 w-3" />
          firewall armed
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onReloadHosts}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 transition hover:border-slate-700 hover:text-slate-100"
        >
          <RefreshCw className="h-3 w-3" />
          Reload
        </button>
        <button
          type="button"
          onClick={onToggleRedact}
          title="Shortcut: Cmd/Ctrl + Shift + B"
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
            redactMode
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
              : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-slate-100'
          }`}
        >
          {redactMode ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          {redactMode ? 'Redaction ON' : 'Share-Screen'}
        </button>
      </div>
    </header>
  );
}
