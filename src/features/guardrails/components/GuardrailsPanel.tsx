import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { checkCommandSafety, redactSecrets } from '@/shared/ipc';
import type { Environment, FirewallVerdict, RedactionResult } from '@/shared/types';

export function GuardrailsPanel() {
  const [command, setCommand] = useState('rm -rf /var/www/app');
  const [environment, setEnvironment] = useState<Environment>('prod');
  const [isPaste, setIsPaste] = useState(true);
  const [verdict, setVerdict] = useState<FirewallVerdict | null>(null);

  const [secretSample, setSecretSample] = useState(
    'AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE\nDATABASE_PASSWORD=correcthorsebatterystaple\nSERVICE_ENV=production',
  );
  const [redacted, setRedacted] = useState<RedactionResult | null>(null);

  const runFirewall = async () => {
    setVerdict(await checkCommandSafety(command, environment, isPaste));
  };

  const runRedactor = async () => {
    setRedacted(await redactSecrets(secretSample));
  };

  return (
    <div className="grid h-full grid-cols-1 gap-4 overflow-y-auto bg-slate-950 p-5 lg:grid-cols-2">
      <section className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/40 p-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-teal-300" />
          <h2 className="text-sm font-semibold text-slate-100">Command Firewall & Paste Shield</h2>
        </div>
        <p className="text-xs text-slate-400">
          Exercises the Rust <code className="text-slate-200">tiphys-core::safety::firewall</code>{' '}
          engine over Tauri 2 IPC.
        </p>

        <textarea
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          rows={4}
          className="rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-200 outline-none focus:border-teal-500/50"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value as Environment)}
              className="rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
            >
              <option value="prod">prod</option>
              <option value="staging">staging</option>
              <option value="dev">dev</option>
            </select>
            <label className="flex items-center gap-1.5 text-xs text-slate-400">
              <input
                type="checkbox"
                checked={isPaste}
                onChange={(e) => setIsPaste(e.target.checked)}
              />
              simulate paste
            </label>
          </div>
          <button
            type="button"
            onClick={runFirewall}
            className="rounded-md bg-teal-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-teal-400"
          >
            Inspect
          </button>
        </div>

        {verdict ? (
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs">
            <p className="font-semibold text-slate-200">
              Risk: <span className="text-teal-300 uppercase">{verdict.risk}</span> | Confirm
              required: {verdict.requiresConfirmation ? 'yes' : 'no'}
            </p>
            <ul className="mt-2 space-y-1 text-slate-400">
              {verdict.findings.length === 0 ? (
                <li>No risky patterns matched.</li>
              ) : (
                verdict.findings.map((f, idx) => (
                  <li key={`${f.rule}-${idx}`}>
                    <span className="font-mono text-amber-300">[{f.rule}]</span> {f.message}
                  </li>
                ))
              )}
            </ul>
          </div>
        ) : null}
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/40 p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-teal-300" />
          <h2 className="text-sm font-semibold text-slate-100">Live Secret Redactor</h2>
        </div>
        <p className="text-xs text-slate-400">
          Masks API tokens, JWTs, PEM blocks, and secret assignments for share-screen mode or
          incident bundles.
        </p>

        <textarea
          value={secretSample}
          onChange={(e) => setSecretSample(e.target.value)}
          rows={5}
          className="rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-200 outline-none focus:border-teal-500/50"
        />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={runRedactor}
            className="rounded-md bg-teal-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-teal-400"
          >
            Redact
          </button>
        </div>

        {redacted ? (
          <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
            <p className="mb-2 text-[11px] font-medium text-teal-300">
              Redacted {redacted.redactionCount} secret(s)
            </p>
            <pre className="whitespace-pre-wrap font-mono text-xs text-slate-200">
              {redacted.output}
            </pre>
          </div>
        ) : null}
      </section>
    </div>
  );
}
