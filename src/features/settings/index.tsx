import { Options, Tool, Action } from '@/shared/ui';
import { AppearancePanel } from './components/AppearancePanel';
import { Providers } from './Providers';
export function Connections() {
  return (
    <Tool title="Connection types" sub="Provider availability in this build">
      <Providers />
    </Tool>
  );
}
export function SettingsView() {
  return (
    <Tool
      title="Appearance & input"
      sub="Customize app accent, host categories, per-host colors, and shortcuts."
    >
      <AppearancePanel />
      <h2>Terminal defaults</h2>
      <Options
        rows={[
          ['Base theme', 'Graphite'],
          ['Font', 'Geist Mono · 13 px'],
          ['Layout', 'Tabs and split panes'],
          ['Mobile input row', 'Ctrl, arrows, tmux keys'],
        ]}
      />
      <h2>Keyboard shortcuts</h2>
      <Options
        rows={[
          ['Search hosts and tools', '⌘ / Ctrl + K'],
          ['Screen privacy', '⌘ / Ctrl + Shift + B'],
          ['Lock workspace', '⌘ / Ctrl + Shift + L'],
          ['Terminal, files, guardrails, Time Machine', '⌘ / Ctrl + 1, 2, 3, 4'],
        ]}
      />
    </Tool>
  );
}
export function Sessions() {
  return (
    <Tool title="Session defaults" sub="Terminal settings preview">
      <h2>Remote sessions</h2>
      <Options
        rows={[
          ['Reattach', 'tmux, zellij or screen'],
          ['Keepalive', '30 seconds'],
          ['TUI layout', 'Restore pane geometry'],
          ['Terminfo & shell integration', 'Ask before installation'],
          ['External terminal', 'System default'],
        ]}
      />
      <h2>Input & output</h2>
      <Options
        rows={[
          ['Renderer', 'GPU acceleration with fallback'],
          ['Completion', 'Command composer only'],
          ['Syntax highlighting', 'Shell and structured output'],
          ['Timestamps', 'Per output line'],
          ['Pattern alerts', 'No triggers'],
          ['Session recording', 'Off'],
        ]}
      />
    </Tool>
  );
}
export function Sync() {
  return (
    <Tool title="Sync & storage" sub="Standalone mode · No account required">
      <h2>Local vault</h2>
      <Options
        rows={[
          ['Database', 'SQLite with SQLCipher'],
          ['Search', 'FTS5'],
          ['Sync status', 'Offline'],
        ]}
      />
      <h2>Encrypted sync destinations</h2>
      <Options
        rows={[
          ['Self-hosted', 'Docker sync server'],
          ['Git', 'Repository, GitHub Gist or Gitea'],
          ['Shared folder', 'Syncthing, Dropbox, Google Drive, OneDrive or SMB'],
          ['Concurrent changes', 'Keep both for review'],
        ]}
      />
      <div className="mt-4">
        <Action disabled>Connect destination</Action>
      </div>
    </Tool>
  );
}
export function Platform() {
  return (
    <Tool title="Device & updates" sub="Device preferences preview">
      <h2>Authentication</h2>
      <Options
        rows={[
          ['Biometrics', 'Face ID, Touch ID or fingerprint'],
          ['App PIN', 'Not configured'],
          ['TOTP authenticator', 'No enrolled accounts'],
          ['Passkeys', 'WebAuthn'],
        ]}
      />
      <h2>Clients and updates</h2>
      <Options
        rows={[
          ['Desktop targets', 'macOS, Windows, Linux'],
          ['Other targets', 'Web, iOS, Android'],
          ['Automatic updates', 'Unavailable in preview'],
        ]}
      />
    </Tool>
  );
}
