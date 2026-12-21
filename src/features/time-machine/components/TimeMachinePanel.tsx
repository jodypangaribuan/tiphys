import { GitCompareArrows } from 'lucide-react';
import { useState } from 'react';
import { diffConfigText, getConfigValidator } from '@/shared/ipc';
import type { LineDiff, ValidatorSpec } from '@/shared/types';

export function TimeMachinePanel() {
  const [remotePath, setRemotePath] = useState('/etc/nginx/sites-enabled/app.conf');
  const [before, setBefore] = useState('server {\n  listen 80;\n  server_name example.com;\n}\n');
  const [after, setAfter] = useState(
    'server {\n  listen 443 ssl http2;\n  server_name example.com;\n  ssl_protocols TLSv1.3;\n}\n',
  );
  const [diff, setDiff] = useState<LineDiff | null>(null);
  const [validator, setValidator] = useState<ValidatorSpec | null>(null);

  const runDiff = async () => {
    const [nextDiff, nextValidator] = await Promise.all([
      diffConfigText(before, after),
      getConfigValidator(remotePath),
    ]);
    setDiff(nextDiff);
    setValidator(nextValidator);
  };

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto bg-slate-950 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GitCompareArrows className="h-4 w-4 text-teal-300" />
          <h2 className="text-sm font-semibold text-slate-100">Config Time Machine Diff</h2>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={remotePath}
            onChange={(e) => setRemotePath(e.target.value)}
            className="w-64 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-200 outline-none focus:border-teal-500/50"
          />
          <button
            type="button"
            onClick={runDiff}
            className="rounded-md bg-teal-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-teal-400"
          >
            Compute Diff
          </button>
        </div>
      </div>

      {validator ? (
        <div className="rounded-lg border border-teal-500/30 bg-teal-500/10 px-3 py-2 text-xs text-teal-200">
          Pre-save validator: <code className="font-semibold">{validator.command}</code> (
          {validator.description})
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <textarea
          value={before}
          onChange={(e) => setBefore(e.target.value)}
          rows={8}
          className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 font-mono text-xs text-slate-200 outline-none focus:border-teal-500/50"
        />
        <textarea
          value={after}
          onChange={(e) => setAfter(e.target.value)}
          rows={8}
          className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 font-mono text-xs text-slate-200 outline-none focus:border-teal-500/50"
        />
      </div>

      {diff ? (
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40">
          <div className="flex items-center gap-3 border-b border-slate-800 px-3 py-2 text-xs">
            <span className="text-emerald-400">+{diff.additions}</span>
            <span className="text-rose-400">-{diff.deletions}</span>
          </div>
          <pre className="overflow-x-auto p-3 font-mono text-xs leading-6">
            {diff.lines.map((line, idx) => {
              const style =
                line.tag === 'insert'
                  ? 'bg-emerald-500/10 text-emerald-300'
                  : line.tag === 'delete'
                    ? 'bg-rose-500/10 text-rose-300'
                    : 'text-slate-400';
              const prefix = line.tag === 'insert' ? '+' : line.tag === 'delete' ? '-' : ' ';
              return (
                <div key={idx} className={`px-2 ${style}`}>
                  {prefix} {line.content.replace(/\n$/, '')}
                </div>
              );
            })}
          </pre>
        </div>
      ) : null}
    </div>
  );
}
