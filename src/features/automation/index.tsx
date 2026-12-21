import { useState } from 'react';
import { Action, Options, Tool } from '@/shared/ui';
import type { WorkspaceProps } from '@/shared/types';
export function Assistant({ host, onNavigate }: WorkspaceProps) {
  const [preview, set] = useState(false);
  return (
    <Tool
      title="AI assistant"
      sub="No model connected. Nothing leaves this device."
      actions={<Action onClick={() => onNavigate('permissions')}>Permissions</Action>}
    >
      <div className="form-row">
        <label>
          Provider
          <select className="field">
            <option>Ollama · Local</option>
            <option>Remote · Own API key</option>
          </select>
        </label>
        <label>
          Context
          <select className="field">
            <option>Selected terminal output</option>
            <option>Incident report</option>
          </select>
        </label>
      </div>
      <h2>Context from {host.alias}</h2>
      <pre>GET /checkout/health 502{'\n'}Authorization [redacted]</pre>
      <textarea
        className="editor mt-4"
        aria-label="Assistant prompt"
        rows={4}
        placeholder="Draft a question about this output"
      />
      <div className="flex gap-2 mt-3">
        <Action onClick={() => set(!preview)}>Preview suggestion</Action>
        <Action disabled>Send</Action>
      </div>
      {preview && (
        <div>
          <h2>Example draft</h2>
          <pre>systemctl status nginx</pre>
        </div>
      )}
    </Tool>
  );
}
export function Automation({ onNavigate }: WorkspaceProps) {
  return (
    <Tool
      title="Developer tools"
      sub="Local CLI and external clients"
      actions={<Action onClick={() => onNavigate('permissions')}>Review scopes</Action>}
    >
      <h2>Command line</h2>
      <pre>tiphys providers --json{'\n'}tiphys hosts --json</pre>
      <h2>API bridge</h2>
      <Options
        rows={[
          ['REST listener', 'Disabled'],
          ['Protocol links', 'ssh://, sftp://, telnet://'],
          ['Open behavior', 'Preview destination'],
        ]}
      />
      <h2>MCP server</h2>
      <Options
        rows={[
          ['tiphys-mcp', 'Manifest only'],
          ['Allowed tools', 'None'],
          ['Host credentials', 'Never shared'],
        ]}
      />
    </Tool>
  );
}
export function Plugins() {
  return (
    <Tool
      title="Extensions"
      sub="No plugins installed"
      actions={<Action disabled>Install extension</Action>}
    >
      <Options
        rows={[
          ['Sandbox', 'Required'],
          ['File and network access', 'Denied by default'],
        ]}
      />
      <h2>Declarative configuration</h2>
      <textarea
        className="editor"
        aria-label="Lua configuration preview"
        rows={7}
        defaultValue={'return {\n  theme = "graphite",\n  extensions = {},\n}'}
      />
      <p>Lua draft only. No code is evaluated.</p>
    </Tool>
  );
}
