import { RevisionDiff } from './RevisionDiff';
import { useState } from 'react';
import { diffConfigText, getConfigValidator, isTauriRuntime } from '@/shared/ipc';
import type { LineDiff, ValidatorSpec } from '@/shared/types';

export function TimeMachinePanel() {
  const [remotePath, setRemotePath] = useState('/etc/nginx/sites-enabled/app.conf');
  const [before, setBefore] = useState('server {\n  listen 80;\n  server_name example.com;\n}\n');
  const [after, setAfter] = useState(
    'server {\n  listen 443 ssl http2;\n  server_name example.com;\n  ssl_protocols TLSv1.3;\n}\n',
  );
  const [result, setResult] = useState<{ diff: LineDiff; validator: ValidatorSpec | null } | null>(
    null,
  );
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const runDiff = async () => {
    setPending(true);
    setFailed(false);
    try {
      const [diff, validator] = await Promise.all([
        diffConfigText(before, after),
        getConfigValidator(remotePath),
      ]);
      setResult({ diff, validator });
    } catch {
      setResult(null);
      setFailed(true);
    } finally {
      setPending(false);
    }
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
      <fieldset
        disabled={pending}
        onChange={() => {
          setResult(null);
          setFailed(false);
        }}
        className="min-w-0"
      >
        <div className="mt-5 flex items-center gap-3 border-t border-line pt-5">
          <input
            value={remotePath}
            aria-label="Config path"
            onChange={(e) => setRemotePath(e.target.value)}
            className="field flex-1 font-mono text-[13px]"
            spellCheck={false}
          />
          <button disabled={!desktop} onClick={runDiff} className="primary-button min-h-9">
            {pending ? 'Comparing…' : 'Compare'}
          </button>
        </div>
        <div className="mt-6 grid gap-4 min-[875px]:grid-cols-2">
          <label className="min-w-0 font-medium">
            Original
            <textarea
              value={before}
              onChange={(e) => setBefore(e.target.value)}
              rows={6}
              className="editor mt-2 font-normal"
              spellCheck={false}
            />
          </label>
          <label className="min-w-0 font-medium">
            Draft
            <textarea
              value={after}
              onChange={(e) => setAfter(e.target.value)}
              rows={6}
              className="editor mt-2 font-normal"
              spellCheck={false}
            />
          </label>
        </div>
      </fieldset>
      {failed && <p role="alert">Unable to compare revisions. Try again.</p>}
      {result && (
        <div className="mt-6" aria-live="polite">
          <RevisionDiff diff={result.diff} path={remotePath} />
          {result.validator && (
            <p className="mt-4">
              Suggested validator <code className="text-ink">{result.validator.command}</code>.{' '}
              {result.validator.description}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
