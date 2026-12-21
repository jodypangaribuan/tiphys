import { useState } from 'react';
import { diffConfigText, getConfigValidator, isTauriRuntime } from '@/shared/ipc';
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

  const desktop = isTauriRuntime();
  return (
    <div className="tool">
      <h1>Time Machine</h1>
      <p>
        {desktop
          ? 'Compare two revisions and see which validator applies to this path.'
          : 'Open the desktop app to compare revisions and find a validator.'}
      </p>
      <div className="mt-7 flex items-center gap-3 border-t border-line pt-7">
        <input
          value={remotePath}
          aria-label="Config path"
          onChange={(e) => setRemotePath(e.target.value)}
          className="field flex-1 font-mono text-[13px]"
          spellCheck={false}
        />
        <button disabled={!desktop} onClick={runDiff} className="primary-button min-h-9">
          Compare
        </button>
      </div>
      <div className="mt-6 grid gap-4 min-[875px]:grid-cols-2">
        <label className="min-w-0 font-medium">
          Original
          <textarea
            value={before}
            onChange={(e) => setBefore(e.target.value)}
            rows={9}
            className="editor mt-2 font-normal"
            spellCheck={false}
          />
        </label>
        <label className="min-w-0 font-medium">
          Draft
          <textarea
            value={after}
            onChange={(e) => setAfter(e.target.value)}
            rows={9}
            className="editor mt-2 font-normal"
            spellCheck={false}
          />
        </label>
      </div>
      {diff && (
        <section className="mt-6 border-t border-line pt-5" aria-live="polite">
          <div className="mb-3 flex items-center gap-3 font-medium">
            Changes
            <span className="font-mono text-accent">+{diff.additions}</span>
            <span className="font-mono text-rose-300">-{diff.deletions}</span>
          </div>
          <pre className="py-2">
            {diff.lines.map((line, index) => (
              <span
                key={index}
                className={`block px-3 ${
                  line.tag === 'insert'
                    ? 'bg-teal-400/10 text-teal-200'
                    : line.tag === 'delete'
                      ? 'bg-rose-400/10 text-rose-200'
                      : 'text-subtle'
                }`}
              >
                <span className="mr-3 inline-block w-5 text-right text-muted select-none">
                  {line.oldIndex}
                </span>
                <span className="mr-3 inline-block w-5 text-right text-muted select-none">
                  {line.newIndex}
                </span>
                {line.tag === 'insert' ? '+ ' : line.tag === 'delete' ? '- ' : '  '}
                {line.content.replace(/\n$/, '')}
              </span>
            ))}
          </pre>
          {validator && (
            <p className="mt-4">
              Suggested validator <code className="text-ink">{validator.command}</code>.{' '}
              {validator.description}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
