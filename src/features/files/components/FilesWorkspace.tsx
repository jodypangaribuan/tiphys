import { useState } from 'react';
import { Folder, Document, Transfer, Parent } from '@/shared/icons';
import type { WorkspaceProps } from '@/shared/types';
import { Tool, Action, Rows } from '@/shared/ui';

const listing: Record<string, string[]> = {
  '/': ['etc/', 'var/', 'home/'],
  '/etc': ['nginx/', 'hosts', 'os-release'],
  '/etc/nginx': ['sites-enabled/', 'nginx.conf', 'mime.types'],
  '/etc/nginx/sites-enabled': ['app.conf', 'default.conf'],
  '/var': ['log/'],
  '/var/log': ['access.log', 'error.log'],
  '/home': ['deploy/'],
  '/home/deploy': ['app/'],
  '/home/deploy/app': ['compose.yaml', 'README.md'],
  '~': ['Projects/', 'Downloads/'],
  '~/Projects': ['checkout/', 'infra/'],
  '~/Projects/checkout': ['README.md', 'app.conf', 'compose.yaml'],
  '~/Projects/infra': ['nginx.conf', 'hosts'],
  '~/Downloads': ['incident.pdf', 'network.png'],
};
const examples: Record<string, string> = {
  'app.conf':
    'server {\n    listen 443 ssl;\n    server_name app.example.com;\n\n    location /checkout {\n        proxy_pass http://127.0.0.1:8081;\n    }\n}',
  'nginx.conf': 'worker_processes auto;\nevents { worker_connections 1024; }',
  'default.conf': 'server { listen 80; }',
  'README.md': '# Checkout service\n\nDeployment and monitoring notes.',
  'compose.yaml': 'services:\n  gateway:\n    image: nginx:1.27',
  hosts: '127.0.0.1 localhost',
  'mime.types': 'text/html html;',
  'os-release': 'NAME=Ubuntu',
  'access.log': 'GET /checkout/health 502',
  'error.log': 'Upstream connection refused',
};
function Browser({
  label,
  start,
  choose,
}: {
  label: string;
  start: string;
  choose: (file: string) => void;
}) {
  const [path, go] = useState(start);
  const [filter, set] = useState('');
  const items = listing[path].filter((f) => f.toLowerCase().includes(filter.toLowerCase()));
  return (
    <section className="browser-pane">
      <div className="flex items-center justify-between px-3 pt-3 font-medium">{label}</div>
      <div className="flex items-center gap-1 px-2 py-2 text-xs text-subtle">
        <button
          className="icon-button"
          aria-label={'Parent of ' + path}
          disabled={path === '/' || path === '~'}
          onClick={() => {
            go(path.slice(0, path.lastIndexOf('/')) || '/');
            set('');
          }}
        >
          <Parent width={15} height={15} />
        </button>
        <code>{path}</code>
      </div>
      <input
        className="field mx-3 mb-2 w-[calc(100%-24px)]"
        placeholder="Filter files"
        aria-label={'Filter ' + label}
        value={filter}
        onChange={(e) => set(e.target.value)}
      />
      {items.map((f) => {
        const dir = f.endsWith('/');
        return (
          <button
            className="file-entry"
            key={f}
            onClick={() => {
              if (dir) {
                go((path === '/' ? '' : path) + '/' + f.slice(0, -1));
                set('');
              } else choose(path.replace(/\/$/, '') + '/' + f);
            }}
          >
            {dir ? <Folder className="text-accent" /> : <Document />}
            {f}
            <span>{dir ? '755' : '644'}</span>
          </button>
        );
      })}
      {!items.length && <p className="p-3">No matching files</p>}
    </section>
  );
}
export function FilesWorkspace({
  host,
  onNavigate,
  editor = false,
}: WorkspaceProps & { editor?: boolean }) {
  const [file, pick] = useState(editor ? '/etc/nginx/sites-enabled/app.conf' : '');
  const [mode, method] = useState('SFTP');
  const name = file.split('/').at(-1) ?? '';
  return (
    <Tool
      title={editor ? 'Editor & preview' : 'File browser'}
      sub={host.alias}
      actions={
        <>
          <Action onClick={() => onNavigate('scratchpad')}>Scratchpad</Action>
          <Action onClick={() => onNavigate('transfers')}>
            <Transfer width={14} height={14} />
            Transfers
          </Action>
        </>
      }
    >
      {!editor && (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <select
              aria-label="File access"
              className="field"
              value={mode}
              onChange={(e) => method(e.target.value)}
            >
              <option>SFTP</option>
              <option>Shell</option>
            </select>
            <span className="text-xs text-muted">Drag and drop unavailable in preview</span>
          </div>
          <div className="pair">
            <Browser label="Local device" start="~/Projects/checkout" choose={pick} />
            <Browser
              label={host.alias + ' · ' + mode}
              start="/etc/nginx/sites-enabled"
              choose={pick}
            />
          </div>
        </>
      )}
      {file && (
        <>
          <h2 className="break-all">{file}</h2>
          {examples[name] ? (
            <textarea
              className="editor"
              key={file}
              aria-label="File draft"
              spellCheck={false}
              rows={editor ? 14 : 7}
              defaultValue={examples[name]}
            />
          ) : (
            <div className="placeholder-media">
              <Document width={28} height={28} />
              {name} · Preview unavailable
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Action onClick={() => onNavigate('time-machine')}>Compare revisions</Action>
            <Action disabled>Save</Action>
            {!editor && <Action onClick={() => pick('')}>Close preview</Action>}
          </div>
        </>
      )}
      <h2>{editor ? 'Preview formats' : 'File actions'}</h2>
      {editor ? (
        <p>Images, PDF, Markdown, audio and video previews are planned.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {['Upload', 'Download', 'Rename', 'Move', 'Permissions', 'Search in files', 'Delete'].map(
            (a) => (
              <Action disabled key={a}>
                {a}
              </Action>
            ),
          )}
        </div>
      )}
    </Tool>
  );
}

export function Transfers({ host }: WorkspaceProps) {
  const [state, change] = useState('Paused');
  return (
    <Tool title="Transfer queue" sub="Staged writes with verification before rename">
      <Rows
        head={['Item', 'Route', 'Progress', 'Status']}
        rows={[
          ['release.tar.gz', 'Local → ' + host.alias, '18 / 24 MB', state],
          ['nginx.conf', host.alias + ' → api-staging', '4 KB', 'Complete'],
        ]}
      />
      <div className="my-4 flex gap-2">
        <Action
          disabled={state === 'Cancelled'}
          onClick={() => change(state === 'Paused' ? 'Queued' : 'Paused')}
        >
          {state === 'Paused' ? 'Resume preview' : 'Pause'}
        </Action>
        <Action onClick={() => change(state === 'Cancelled' ? 'Paused' : 'Cancelled')}>
          {state === 'Cancelled' ? 'Reset' : 'Cancel'}
        </Action>
      </div>
    </Tool>
  );
}
export function Scratchpad({ host }: WorkspaceProps) {
  return (
    <Tool title="Scratchpad" sub="Preview a one-time transfer">
      <div className="flex flex-wrap gap-3 mb-4">
        <select className="field" aria-label="From">
          <option>Local</option>
          <option>api-staging</option>
        </select>
        <span className="self-center">to {host.alias}</span>
        <select className="field" aria-label="Delivery">
          <option>Standard input</option>
          <option>Temporary file in /tmp</option>
        </select>
      </div>
      <textarea
        className="editor"
        rows={10}
        aria-label="Scratchpad"
        placeholder="Sample text only. Avoid entering credentials."
      />
      <div className="mt-3 flex gap-3 items-center">
        <Action disabled>Send once</Action>
        <span className="text-muted">Cleanup on disconnect</span>
      </div>
    </Tool>
  );
}
