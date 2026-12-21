import { useState } from 'react';
import { checkCommandSafety, isTauriRuntime, redactSecrets } from '@/shared/ipc';
import type { Environment, FirewallVerdict, RedactionResult } from '@/shared/types';

export function GuardrailsPanel() {
  const [command, setCommand] = useState('rm -rf /var/www/app');
  const [environment, setEnvironment] = useState<Environment>('prod');
  const [isPaste, setIsPaste] = useState(true);
  const [verdict, setVerdict] = useState<FirewallVerdict | null>(null);

  const [secretSample, setSecretSample] = useState(
    'DATABASE_PASSWORD=demo_value\nSERVICE_ENV=production',
  );
  const [redacted, setRedacted] = useState<RedactionResult | null>(null);

  const runFirewall = async () => {
    setVerdict(await checkCommandSafety(command, environment, isPaste));
  };

  const runRedactor = async () => {
    setRedacted(await redactSecrets(secretSample));
  };

  const desktop = isTauriRuntime();
  return (
    <div className="tool">
      <h1>Guardrails</h1>
      <p>
        {desktop
          ? 'Inspect commands and mask sample text locally. Nothing runs on a host.'
          : 'Open the desktop app to inspect commands and redact text.'}
      </p>
      <div className="mt-7 grid gap-8 border-t border-line pt-7 min-[1050px]:grid-cols-2">
        <section>
          <h2>
            <label htmlFor="command">Command firewall</label>
          </h2>
          <textarea
            id="command"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            rows={7}
            className="editor mt-3"
            spellCheck={false}
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <select
              value={environment}
              aria-label="Environment"
              onChange={(e) => setEnvironment(e.target.value as Environment)}
              className="field py-1.5"
            >
              <option value="prod">Production</option>
              <option value="staging">Staging</option>
              <option value="dev">Development</option>
            </select>
            <label className="flex items-center gap-2 text-subtle">
              <input
                type="checkbox"
                checked={isPaste}
                onChange={(e) => setIsPaste(e.target.checked)}
              />
              Pasted
            </label>
            <button disabled={!desktop} onClick={runFirewall} className="primary-button ml-auto">
              Inspect
            </button>
          </div>
          {verdict && (
            <div role="status" className="mt-6 border-t border-line pt-4">
              <span
                className={
                  verdict.risk === 'critical'
                    ? 'text-rose-300'
                    : verdict.risk === 'caution'
                      ? 'text-amber-300'
                      : 'text-accent'
                }
              >
                {verdict.risk === 'safe'
                  ? 'No risky patterns matched'
                  : verdict.risk === 'critical'
                    ? 'Critical risk'
                    : 'Caution'}
              </span>
              {verdict.requiresConfirmation && <p>Confirmation required</p>}
              <ul className="mt-2 space-y-2 text-subtle">
                {verdict.findings.map((finding, index) => (
                  <li key={index}>
                    <code className="text-xs text-muted">{finding.rule}</code> {finding.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
        <section className="min-w-0">
          <h2>
            <label htmlFor="sample">Secret redaction</label>
          </h2>
          <textarea
            id="sample"
            value={secretSample}
            onChange={(e) => setSecretSample(e.target.value)}
            rows={7}
            className="editor mt-3"
            spellCheck={false}
          />
          <div className="mt-3 flex justify-end">
            <button disabled={!desktop} onClick={runRedactor} className="primary-button">
              Redact
            </button>
          </div>
          {redacted && (
            <div role="status" className="mt-6 border-t border-line pt-4">
              <p>Masked matches: {redacted.redactionCount}</p>
              <pre className="mt-2 p-3 whitespace-pre-wrap wrap-anywhere">{redacted.output}</pre>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
