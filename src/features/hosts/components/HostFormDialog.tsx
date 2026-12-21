import {
  AlertTriangle,
  KeyRound,
  Plus,
  Route,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { type CSSProperties, type FormEvent, useMemo, useState } from 'react';
import {
  COLOR_SWATCHES,
  type GuardLevel,
  getOwnValue,
  guardLevelLabel,
  hexWithAlpha,
  useCustomization,
} from '@/shared/customization';
import {
  AUTH_METHODS,
  ENCODINGS,
  SERIAL_BAUDS,
  getAuthMeta,
  getProtocolMeta,
  usePreviewHosts,
} from '@/shared/hosts';
import type {
  HostAuthMethod,
  HostEnvVar,
  HostFirewallOverride,
  HostKeyPolicy,
  HostMultiplexer,
  HostProtocol,
  HostProxyKind,
  PreviewHost,
} from '@/shared/types';

type SectionId = 'target' | 'auth' | 'route' | 'session' | 'safety';

interface HostFormDialogProps {
  initialHost?: PreviewHost | null;
  onClose: () => void;
  onSaved: (host: PreviewHost, mode: 'create' | 'edit') => void;
}

const SECTIONS: { id: SectionId; label: string; icon: typeof Server }[] = [
  { id: 'target', label: 'Target & identity', icon: Server },
  { id: 'auth', label: 'Authentication', icon: KeyRound },
  { id: 'route', label: 'Routing & proxy', icon: Route },
  { id: 'session', label: 'Session & env', icon: SlidersHorizontal },
  { id: 'safety', label: 'Tiphys safety', icon: ShieldCheck },
];

export function HostFormDialog({ initialHost = null, onClose, onSaved }: HostFormDialogProps) {
  const { hosts, addHost, updateHost } = usePreviewHosts();
  const { state, addCategory, getCategoryForHost, assignHostCategory, setHostColor } =
    useCustomization();

  const initialProtocol: HostProtocol = initialHost?.protocol ?? 'ssh';
  const initialProtoMeta = getProtocolMeta(initialProtocol);
  const initialCategory = initialHost ? getCategoryForHost(initialHost) : state.categories[0];
  const initialColor = initialHost
    ? (getOwnValue(state.hostColors, initialHost.id) ?? null)
    : null;

  const [section, setSection] = useState<SectionId>('target');
  const [error, setError] = useState<string | null>(null);

  // Target & identity (new hosts default to SSH; editing preserves existing protocol)
  const protocol: HostProtocol = initialProtocol;
  const [alias, setAlias] = useState(initialHost?.alias ?? '');
  const [address, setAddress] = useState(initialHost?.address ?? '');
  const [port, setPort] = useState(
    String(initialHost?.port ?? initialProtoMeta.defaultPort ?? ''),
  );
  const [user, setUser] = useState(initialHost?.user ?? (initialProtoMeta.usesUsername ? 'deploy' : ''));
  const [folder, setFolder] = useState(initialHost?.folder ?? '');
  const [tagsInput, setTagsInput] = useState((initialHost?.tags ?? []).join(', '));
  const [notes, setNotes] = useState(initialHost?.notes ?? '');
  const [categoryId, setCategoryId] = useState(initialCategory.id);
  const [colorOverride, setColorOverride] = useState<string | null>(initialColor);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState<string>(COLOR_SWATCHES[3]);
  const [newCatGuard, setNewCatGuard] = useState<GuardLevel>('warn');

  // Protocol-specific fields
  const [serialBaud, setSerialBaud] = useState(String(initialHost?.serialBaud ?? 115200));
  const [serialDataBits, setSerialDataBits] = useState(initialHost?.serialDataBits ?? '8N1');
  const [moshUdpRange, setMoshUdpRange] = useState(initialHost?.moshUdpRange ?? '60000-61000');
  const [webdavPath, setWebdavPath] = useState(initialHost?.webdavPath ?? '/');
  const [webdavTls, setWebdavTls] = useState(initialHost?.webdavTls ?? true);
  const [smbShare, setSmbShare] = useState(initialHost?.smbShare ?? '');
  const [domain, setDomain] = useState(initialHost?.domain ?? '');

  // Authentication
  const [authMethod, setAuthMethod] = useState<HostAuthMethod>(
    initialHost?.authMethod ?? initialProtoMeta.defaultAuth,
  );
  const [identityRef, setIdentityRef] = useState(initialHost?.identityRef ?? '');
  const [keyIsolation, setKeyIsolation] = useState(initialHost?.keyIsolation ?? true);
  const [fido2Touch, setFido2Touch] = useState<'on-connect' | 'always'>(
    initialHost?.fido2Touch ?? 'on-connect',
  );
  const [agentForwarding, setAgentForwarding] = useState(initialHost?.agentForwarding ?? false);
  const [hostKeyPolicy, setHostKeyPolicy] = useState<HostKeyPolicy>(
    initialHost?.hostKeyPolicy ?? 'strict',
  );

  // Routing & proxy
  const [proxyKind, setProxyKind] = useState<HostProxyKind>(
    initialHost?.proxyKind ?? (initialHost?.proxyJump ? 'jump' : 'none'),
  );
  const [proxyJump, setProxyJump] = useState(initialHost?.proxyJump ?? '');
  const [proxyHost, setProxyHost] = useState(initialHost?.proxyHost ?? '');
  const [proxyPort, setProxyPort] = useState(
    String(initialHost?.proxyPort ?? (initialHost?.proxyKind === 'http' ? 8080 : 1080)),
  );
  const [proxyCommand, setProxyCommand] = useState(initialHost?.proxyCommand ?? '');

  // Session & environment
  const [encoding, setEncoding] = useState(initialHost?.encoding ?? 'UTF-8');
  const [backspace, setBackspace] = useState<'default' | 'del' | 'ctrl-h'>(
    initialHost?.backspace ?? 'default',
  );
  const [keepaliveSec, setKeepaliveSec] = useState(String(initialHost?.keepaliveSec ?? 30));
  const [multiplexer, setMultiplexer] = useState<HostMultiplexer>(
    initialHost?.multiplexer ?? 'auto',
  );
  const [startupSnippet, setStartupSnippet] = useState(initialHost?.startupSnippet ?? '');
  const [envVars, setEnvVars] = useState<HostEnvVar[]>(initialHost?.envVars ?? []);

  // Tiphys safety
  const [firewallOverride, setFirewallOverride] = useState<HostFirewallOverride>(
    initialHost?.firewallOverride ?? 'inherit',
  );
  const [deadmanSec, setDeadmanSec] = useState(String(initialHost?.deadmanSec ?? 60));
  const [passiveRadar, setPassiveRadar] = useState(initialHost?.passiveRadar ?? true);
  const [startRedacted, setStartRedacted] = useState(initialHost?.startRedacted ?? false);

  const isEditing = Boolean(initialHost);
  const protoMeta = getProtocolMeta(protocol);
  const authMeta = getAuthMeta(authMethod);
  const selectedCategory = state.categories.find((c) => c.id === categoryId) ?? state.categories[0];
  const previewColor = colorOverride ?? selectedCategory.color;

  const effectiveFirewall =
    firewallOverride === 'inherit' ? selectedCategory.guardLevel : firewallOverride;

  const existingJumpCandidates = useMemo(
    () => hosts.filter((h) => h.id !== initialHost?.id && (h.protocol ?? 'ssh') === 'ssh'),
    [hosts, initialHost?.id],
  );

  const parsedTags = useMemo(
    () =>
      tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    [tagsInput],
  );

  const routeHops = useMemo(() => {
    const hops = ['This Mac'];
    if (proxyKind === 'jump' && proxyJump.trim()) {
      for (const hop of proxyJump.split(',')) {
        const clean = hop.trim();
        if (clean) hops.push(clean);
      }
    } else if ((proxyKind === 'socks5' || proxyKind === 'http') && proxyHost.trim()) {
      hops.push(proxyKind.toUpperCase() + ' proxy');
    } else if (proxyKind === 'command' && proxyCommand.trim()) {
      hops.push('ProxyCmd');
    }
    hops.push(alias.trim() || address.trim() || 'target');
    return hops;
  }, [proxyKind, proxyJump, proxyHost, proxyCommand, alias, address]);

  function handleCreateCategory() {
    const created = addCategory(newCatName, newCatColor, newCatGuard);
    if (!created) return;
    setCategoryId(created.id);
    setNewCatName('');
    setShowNewCategory(false);
  }

  function appendJumpHost(candidateAlias: string) {
    const existing = proxyJump
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (!existing.includes(candidateAlias)) {
      setProxyJump([...existing, candidateAlias].join(', '));
    }
  }

  function updateEnvRow(index: number, patch: Partial<HostEnvVar>) {
    setEnvVars((current) =>
      current.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanAlias = alias.trim();
    const cleanAddress = address.trim();
    const cleanUser = user.trim();
    const parsedPort = protoMeta.defaultPort === null ? undefined : Number(port.trim());
    const parsedProxyPort =
      proxyKind === 'socks5' || proxyKind === 'http' ? Number(proxyPort.trim()) : undefined;
    const parsedKeepalive = Number(keepaliveSec.trim());
    const parsedDeadman = Number(deadmanSec.trim());

    if (!cleanAlias) {
      setSection('target');
      setError('Host alias is required.');
      return;
    }
    if (!cleanAddress) {
      setSection('target');
      setError(
        protoMeta.id === 'serial'
          ? 'Serial device path is required.'
          : 'Hostname or IP address is required.',
      );
      return;
    }
    if (protoMeta.usesUsername && !cleanUser) {
      setSection('target');
      setError('Username is required for ' + protoMeta.label + '.');
      return;
    }
    if (
      protoMeta.defaultPort !== null &&
      (!Number.isInteger(parsedPort) || (parsedPort ?? 0) < 1 || (parsedPort ?? 0) > 65535)
    ) {
      setSection('target');
      setError('Port must be a whole number between 1 and 65535.');
      return;
    }
    if (proxyKind === 'jump' && !proxyJump.trim()) {
      setSection('route');
      setError('Enter at least one jump host alias or switch routing to Direct.');
      return;
    }
    if (
      (proxyKind === 'socks5' || proxyKind === 'http') &&
      (!proxyHost.trim() ||
        !Number.isInteger(parsedProxyPort) ||
        (parsedProxyPort ?? 0) < 1 ||
        (parsedProxyPort ?? 0) > 65535)
    ) {
      setSection('route');
      setError('Proxy host and a valid port (1 to 65535) are required.');
      return;
    }
    if (proxyKind === 'command' && !proxyCommand.trim()) {
      setSection('route');
      setError('Enter a ProxyCommand template or switch routing to Direct.');
      return;
    }

    const payload = {
      alias: cleanAlias,
      address: cleanAddress,
      group: selectedCategory.name,
      user: protoMeta.usesUsername ? cleanUser : '',
      protocol,
      port: parsedPort,
      folder: folder.trim() || undefined,
      tags: parsedTags.length > 0 ? parsedTags : undefined,
      notes: notes.trim() || undefined,
      authMethod,
      identityRef: authMethod === 'none' ? undefined : identityRef.trim() || undefined,
      keyIsolation:
        authMethod === 'key' || authMethod === 'certificate' || authMethod === 'fido2'
          ? keyIsolation
          : undefined,
      fido2Touch: authMethod === 'fido2' ? fido2Touch : undefined,
      agentForwarding:
        protocol === 'ssh' || protocol === 'mosh' ? agentForwarding : undefined,
      hostKeyPolicy:
        protocol === 'ssh' || protocol === 'mosh' || protocol === 'sftp' || protocol === 'scp'
          ? hostKeyPolicy
          : undefined,
      proxyKind,
      proxyJump: proxyKind === 'jump' ? proxyJump.trim() : undefined,
      proxyHost:
        proxyKind === 'socks5' || proxyKind === 'http' ? proxyHost.trim() : undefined,
      proxyPort: parsedProxyPort,
      proxyCommand: proxyKind === 'command' ? proxyCommand.trim() : undefined,
      serialBaud: protocol === 'serial' ? Number(serialBaud) : undefined,
      serialDataBits: protocol === 'serial' ? serialDataBits : undefined,
      moshUdpRange: protocol === 'mosh' ? moshUdpRange.trim() || undefined : undefined,
      webdavPath: protocol === 'webdav' ? webdavPath.trim() || '/' : undefined,
      webdavTls: protocol === 'webdav' ? webdavTls : undefined,
      smbShare: protocol === 'smb' ? smbShare.trim() || undefined : undefined,
      domain:
        (protocol === 'smb' || protocol === 'rdp') && domain.trim() ? domain.trim() : undefined,
      encoding,
      backspace,
      keepaliveSec: Number.isFinite(parsedKeepalive) ? Math.max(0, parsedKeepalive) : 30,
      multiplexer,
      startupSnippet: startupSnippet.trim() || undefined,
      envVars: envVars.filter((row) => row.key.trim().length > 0),
      firewallOverride,
      deadmanSec: Number.isFinite(parsedDeadman) ? Math.max(0, parsedDeadman) : 60,
      passiveRadar,
      startRedacted,
    };

    if (initialHost) {
      updateHost(initialHost.id, payload);
      assignHostCategory(initialHost.id, selectedCategory.id);
      setHostColor(initialHost.id, colorOverride);
      onSaved(
        {
          id: initialHost.id,
          latency: initialHost.latency,
          ...payload,
          port: parsedPort === protoMeta.defaultPort ? undefined : parsedPort,
        },
        'edit',
      );
      return;
    }

    const created = addHost(payload);
    assignHostCategory(created.id, selectedCategory.id);
    setHostColor(created.id, colorOverride);
    onSaved(created, 'create');
  }

  function sectionMeta(id: SectionId): string {
    if (id === 'target') {
      return protoMeta.defaultPort === null
        ? protoMeta.label
        : protoMeta.label + ' :' + (port.trim() || protoMeta.defaultPort);
    }
    if (id === 'auth') {
      return authMeta.short + (keyIsolation && authMethod === 'key' ? ' · 1:1' : '');
    }
    if (id === 'route') {
      if (proxyKind === 'jump') return 'Bastion chain';
      if (proxyKind === 'socks5') return 'SOCKS5 proxy';
      if (proxyKind === 'http') return 'HTTP proxy';
      if (proxyKind === 'command') return 'ProxyCmd';
      return 'Direct';
    }
    if (id === 'session') {
      return encoding + ' · ' + multiplexer;
    }
    return guardLevelLabel(effectiveFirewall) + ' · ' + (deadmanSec === '0' ? 'No timer' : deadmanSec + 's');
  }

  return (
    <div className="shade host-shade" onClick={onClose}>
      <div
        className="host-modal host-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="host-modal-title"
        style={
          {
            '--host-color': previewColor,
            '--host-border': hexWithAlpha(previewColor, 0.45),
          } as CSSProperties
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div className="host-sheet-rail">
          <div className="host-sheet-brand">
            <p className="briefing-eyebrow">Host commissioning</p>
            <h2 id="host-modal-title">{isEditing ? 'Edit host' : 'New host'}</h2>
          </div>

          <nav className="host-sheet-nav" aria-label="Host configuration sections">
            {SECTIONS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className="host-sheet-tab"
                aria-current={section === id ? 'step' : undefined}
                onClick={() => setSection(id)}
              >
                <Icon size={15} />
                <span className="host-sheet-tab-text">
                  <strong>{label}</strong>
                  <small>{sectionMeta(id)}</small>
                </span>
              </button>
            ))}
          </nav>
        </div>

        <form className="host-sheet-main" onSubmit={handleSubmit}>
          <div className="host-sheet-head">
            <div>
              <h3>{SECTIONS.find((s) => s.id === section)?.label}</h3>
              <p>
                {section === 'target' && protoMeta.summary}
                {section === 'auth' &&
                  'Choose how tiphys authenticates this host. Raw secrets are never stored in preview mode.'}
                {section === 'route' &&
                  'Define direct routing, multi-hop bastion chains, or a local proxy.'}
                {section === 'session' &&
                  'Configure encoding, keepalive, multiplexer reattach, and startup defaults.'}
                {section === 'safety' &&
                  'Override Tiphys guardrails, rollback timers, and passive expiry checks per host.'}
              </p>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="Close dialog"
              onClick={onClose}
            >
              <X size={16} />
            </button>
          </div>

          <div className="host-sheet-body">
            {section === 'target' && (
              <>
                {protoMeta.cleartext && (
                  <div className="host-alert-banner" role="status">
                    <AlertTriangle size={15} />
                    <span>
                      {protoMeta.label} sends data without encryption. Prefer SSH/SFTP or wrap this
                      target inside an SSH tunnel.
                    </span>
                  </div>
                )}

                <div className="host-modal-grid">
                  <label className="host-field">
                    <span>Label / friendly name</span>
                    <input
                      autoFocus
                      className="field"
                      value={alias}
                      onChange={(e) => {
                        setAlias(e.target.value);
                        setError(null);
                      }}
                      placeholder="e.g. api-prod-03"
                    />
                  </label>

                  <div className="host-field">
                    <div className="host-field-head">
                      <label htmlFor="host-category-select">Category</label>
                      <button
                        type="button"
                        className="host-inline-link"
                        onClick={() => setShowNewCategory((open) => !open)}
                      >
                        {showNewCategory ? 'Close' : '+ New category'}
                      </button>
                    </div>
                    <select
                      id="host-category-select"
                      className="field"
                      value={selectedCategory.id}
                      onChange={(e) => setCategoryId(e.target.value)}
                    >
                      {state.categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {showNewCategory && (
                    <div className="host-inline-cat host-field-span">
                      <input
                        type="color"
                        className="cat-color-input"
                        aria-label="New category color"
                        value={newCatColor}
                        onChange={(e) => setNewCatColor(e.target.value)}
                      />
                      <input
                        type="text"
                        className="field flex-1"
                        placeholder="Category name (e.g. Client A, Homelab)"
                        aria-label="New category name"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCreateCategory();
                          }
                        }}
                      />
                      <select
                        className="field host-inline-cat-guard"
                        aria-label="New category guardrail level"
                        value={newCatGuard}
                        onChange={(e) => setNewCatGuard(e.target.value as GuardLevel)}
                      >
                        <option value="strict">Armed</option>
                        <option value="warn">Caution</option>
                        <option value="open">Open</option>
                      </select>
                      <button
                        type="button"
                        className="cat-add-btn"
                        disabled={!newCatName.trim()}
                        onClick={handleCreateCategory}
                      >
                        <Plus size={13} />
                        Add
                      </button>
                    </div>
                  )}

                  <label className={protoMeta.defaultPort === null ? 'host-field host-field-span' : 'host-field'}>
                    <span>{protocol === 'serial' ? 'Device path' : 'Hostname or IP'}</span>
                    <input
                      className="field"
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        setError(null);
                      }}
                      placeholder={
                        protocol === 'serial' ? '/dev/cu.usbserial-0001' : '203.0.113.10 or app.example.com'
                      }
                    />
                  </label>

                  {protoMeta.defaultPort !== null && (
                    <label className="host-field">
                      <span>Port</span>
                      <input
                        className="field"
                        inputMode="numeric"
                        value={port}
                        onChange={(e) => {
                          setPort(e.target.value);
                          setError(null);
                        }}
                        placeholder={String(protoMeta.defaultPort)}
                      />
                    </label>
                  )}

                  {protoMeta.usesUsername && (
                    <label className="host-field">
                      <span>Username</span>
                      <input
                        className="field"
                        value={user}
                        onChange={(e) => {
                          setUser(e.target.value);
                          setError(null);
                        }}
                        placeholder="deploy"
                      />
                    </label>
                  )}

                  <label className="host-field">
                    <span>Folder / subgroup (optional)</span>
                    <input
                      className="field"
                      value={folder}
                      onChange={(e) => setFolder(e.target.value)}
                      placeholder="e.g. EU-Central / Payments"
                    />
                  </label>

                  {protocol === 'serial' && (
                    <>
                      <label className="host-field">
                        <span>Baud rate</span>
                        <select
                          className="field"
                          value={serialBaud}
                          onChange={(e) => setSerialBaud(e.target.value)}
                        >
                          {SERIAL_BAUDS.map((b) => (
                            <option key={b} value={b}>
                              {b} bps
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="host-field">
                        <span>Data / parity / stop</span>
                        <select
                          className="field"
                          value={serialDataBits}
                          onChange={(e) => setSerialDataBits(e.target.value)}
                        >
                          <option value="8N1">8N1 (standard)</option>
                          <option value="8E1">8E1</option>
                          <option value="8O1">8O1</option>
                          <option value="7E1">7E1</option>
                        </select>
                      </label>
                    </>
                  )}

                  {protocol === 'mosh' && (
                    <label className="host-field host-field-span">
                      <span>Mosh UDP port range</span>
                      <input
                        className="field"
                        value={moshUdpRange}
                        onChange={(e) => setMoshUdpRange(e.target.value)}
                        placeholder="60000-61000"
                      />
                    </label>
                  )}

                  {protocol === 'webdav' && (
                    <>
                      <label className="host-field">
                        <span>Base path</span>
                        <input
                          className="field"
                          value={webdavPath}
                          onChange={(e) => setWebdavPath(e.target.value)}
                          placeholder="/remote.php/dav/files/"
                        />
                      </label>
                      <label className="host-toggle-card">
                        <input
                          type="checkbox"
                          checked={webdavTls}
                          onChange={(e) => setWebdavTls(e.target.checked)}
                        />
                        <span>
                          <strong>Require TLS (HTTPS)</strong>
                          <small>Reject plaintext HTTP endpoints</small>
                        </span>
                      </label>
                    </>
                  )}

                  {(protocol === 'smb' || protocol === 'rdp') && (
                    <label className="host-field">
                      <span>Domain / workgroup (optional)</span>
                      <input
                        className="field"
                        value={domain}
                        onChange={(e) => setDomain(e.target.value)}
                        placeholder="CORP"
                      />
                    </label>
                  )}

                  {protocol === 'smb' && (
                    <label className="host-field">
                      <span>Share name</span>
                      <input
                        className="field"
                        value={smbShare}
                        onChange={(e) => setSmbShare(e.target.value)}
                        placeholder="backups"
                      />
                    </label>
                  )}

                  <label className="host-field host-field-span">
                    <span>Tags (comma separated)</span>
                    <input
                      className="field"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="nginx, checkout, eu-west, oncall"
                    />
                  </label>

                  <label className="host-field host-field-span">
                    <span>Notes (optional)</span>
                    <textarea
                      className="editor host-notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Runbook hints, owner team, or maintenance window."
                    />
                  </label>
                </div>

                <div className="host-field">
                  <span>Host accent color</span>
                  <div className="host-modal-colors">
                    <i
                      className="host-modal-color-preview"
                      style={{ background: previewColor }}
                      aria-hidden="true"
                    />
                    {COLOR_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        className="swatch-dot"
                        aria-label={'Set host color ' + swatch}
                        aria-pressed={previewColor.toLowerCase() === swatch.toLowerCase()}
                        style={{ background: swatch }}
                        onClick={() => setColorOverride(swatch)}
                      />
                    ))}
                    <input
                      type="color"
                      className="swatch-picker"
                      aria-label="Custom host color"
                      value={previewColor}
                      onChange={(e) => setColorOverride(e.target.value)}
                    />
                    {colorOverride && (
                      <button
                        type="button"
                        className="swatch-reset"
                        onClick={() => setColorOverride(null)}
                      >
                        Auto
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {section === 'auth' && (
              <>
                <div className="host-section-block">
                  <span className="host-block-label">
                    Authentication method for {protoMeta.label}
                  </span>
                  <div className="host-choice-grid">
                    {protoMeta.authMethods.map((method) => {
                      const info = AUTH_METHODS[method];
                      return (
                        <button
                          key={method}
                          type="button"
                          className="host-choice-card"
                          aria-pressed={authMethod === method}
                          onClick={() => setAuthMethod(method)}
                        >
                          <strong>{info.label}</strong>
                          <small>{info.hint}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {authMethod !== 'none' && (
                  <label className="host-field">
                    <span>{authMeta.refLabel}</span>
                    <input
                      className="field"
                      value={identityRef}
                      onChange={(e) => setIdentityRef(e.target.value)}
                      placeholder={authMeta.refPlaceholder}
                    />
                  </label>
                )}

                {authMethod === 'fido2' && (
                  <label className="host-field">
                    <span>Hardware touch policy</span>
                    <select
                      className="field"
                      value={fido2Touch}
                      onChange={(e) => setFido2Touch(e.target.value as 'on-connect' | 'always')}
                    >
                      <option value="on-connect">Verify touch on session connect</option>
                      <option value="always">Require touch for every signing request</option>
                    </select>
                  </label>
                )}

                {(authMethod === 'key' || authMethod === 'certificate' || authMethod === 'fido2') && (
                  <label className="host-toggle-card">
                    <input
                      type="checkbox"
                      checked={keyIsolation}
                      onChange={(e) => setKeyIsolation(e.target.checked)}
                    />
                    <span>
                      <strong>Strict 1:1 key isolation (#4)</strong>
                      <small>
                        Only offer this single identity to this host. Prevents auth-failure lockouts
                        and stops servers probing your other keys.
                      </small>
                    </span>
                  </label>
                )}

                {(protocol === 'ssh' || protocol === 'mosh') && (
                  <label className="host-toggle-card">
                    <input
                      type="checkbox"
                      checked={agentForwarding}
                      onChange={(e) => setAgentForwarding(e.target.checked)}
                    />
                    <span>
                      <strong>SSH agent forwarding (defaults off)</strong>
                      <small>
                        Allow this remote host to request signatures from your local agent. Keep off
                        unless you explicitly trust every root user on the target.
                      </small>
                    </span>
                  </label>
                )}

                {(protocol === 'ssh' ||
                  protocol === 'mosh' ||
                  protocol === 'sftp' ||
                  protocol === 'scp') && (
                  <label className="host-field">
                    <span>Host key verification policy</span>
                    <select
                      className="field"
                      value={hostKeyPolicy}
                      onChange={(e) => setHostKeyPolicy(e.target.value as HostKeyPolicy)}
                    >
                      <option value="strict">Strict (block changes, compare rebuild vs MITM)</option>
                      <option value="ask">Ask before trusting new fingerprints</option>
                      <option value="tofu">Trust on first use (warn on subsequent change)</option>
                    </select>
                  </label>
                )}

                {(authMethod === 'password' || authMethod === 'interactive') && (
                  <div className="host-info-banner">
                    <ShieldCheck size={15} />
                    <span>
                      Preview mode intentionally has no plaintext password box. Real passwords,
                      passphrases, and TOTP seeds will live in the OS keyring and SQLCipher vault
                      when IPC write commands are wired.
                    </span>
                  </div>
                )}
              </>
            )}

            {section === 'route' && (
              <>
                <div className="host-section-block">
                  <span className="host-block-label">Connection route</span>
                  <div className="host-choice-grid host-choice-grid-compact">
                    {(
                      [
                        ['none', 'Direct', 'Connect straight from this device.'],
                        ['jump', 'Jump / bastion', 'Multi-hop SSH ProxyJump chain.'],
                        ['socks5', 'SOCKS5 proxy', 'Tunnel through a local or VPN SOCKS5 proxy.'],
                        ['http', 'HTTP CONNECT', 'Traverse a corporate HTTP proxy.'],
                        ['command', 'ProxyCommand', 'Custom stdio command template.'],
                      ] as const
                    )
                      .filter(([id]) => (id === 'jump' ? protoMeta.usesJumpHost : true))
                      .map(([id, label, hint]) => (
                        <button
                          key={id}
                          type="button"
                          className="host-choice-card"
                          aria-pressed={proxyKind === id}
                          onClick={() => {
                            setProxyKind(id);
                            setError(null);
                          }}
                        >
                          <strong>{label}</strong>
                          <small>{hint}</small>
                        </button>
                      ))}
                  </div>
                </div>

                {proxyKind === 'jump' && (
                  <div className="host-section-block">
                    <label className="host-field">
                      <span>Jump host chain (comma separated order)</span>
                      <input
                        className="field"
                        value={proxyJump}
                        onChange={(e) => {
                          setProxyJump(e.target.value);
                          setError(null);
                        }}
                        placeholder="bastion-eu, jump-db"
                      />
                    </label>
                    {existingJumpCandidates.length > 0 && (
                      <div className="host-hop-suggestions">
                        <small>Quick add existing SSH host:</small>
                        <div>
                          {existingJumpCandidates.slice(0, 6).map((cand) => (
                            <button
                              key={cand.id}
                              type="button"
                              className="host-hop-chip"
                              onClick={() => appendJumpHost(cand.alias)}
                            >
                              + {cand.alias}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {(proxyKind === 'socks5' || proxyKind === 'http') && (
                  <div className="host-modal-grid">
                    <label className="host-field">
                      <span>Proxy host</span>
                      <input
                        className="field"
                        value={proxyHost}
                        onChange={(e) => {
                          setProxyHost(e.target.value);
                          setError(null);
                        }}
                        placeholder="127.0.0.1"
                      />
                    </label>
                    <label className="host-field">
                      <span>Proxy port</span>
                      <input
                        className="field"
                        inputMode="numeric"
                        value={proxyPort}
                        onChange={(e) => {
                          setProxyPort(e.target.value);
                          setError(null);
                        }}
                        placeholder={proxyKind === 'http' ? '8080' : '1080'}
                      />
                    </label>
                  </div>
                )}

                {proxyKind === 'command' && (
                  <label className="host-field">
                    <span>ProxyCommand template</span>
                    <input
                      className="field"
                      value={proxyCommand}
                      onChange={(e) => {
                        setProxyCommand(e.target.value);
                        setError(null);
                      }}
                      placeholder="cloudflared access ssh --hostname %h"
                    />
                  </label>
                )}

                <div className="host-route-preview" aria-label="Live route preview">
                  <small>Effective path (#11 Topology)</small>
                  <div className="briefing-route">
                    {routeHops.map((hop, index) => (
                      <div key={hop + index} className="contents">
                        {index > 0 && <span className="briefing-wire" />}
                        <span
                          className="briefing-hop"
                          data-target={index === routeHops.length - 1 ? 'true' : undefined}
                        >
                          {hop}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {section === 'session' && (
              <>
                <div className="host-modal-grid">
                  <label className="host-field">
                    <span>Character encoding</span>
                    <select
                      className="field"
                      value={encoding}
                      onChange={(e) => setEncoding(e.target.value)}
                    >
                      {ENCODINGS.map((enc) => (
                        <option key={enc} value={enc}>
                          {enc}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="host-field">
                    <span>Backspace sequence</span>
                    <select
                      className="field"
                      value={backspace}
                      onChange={(e) =>
                        setBackspace(e.target.value as 'default' | 'del' | 'ctrl-h')
                      }
                    >
                      <option value="default">Default (terminal auto)</option>
                      <option value="del">DEL (0x7F)</option>
                      <option value="ctrl-h">Ctrl+H (0x08)</option>
                    </select>
                  </label>

                  <label className="host-field">
                    <span>Keepalive interval (sec)</span>
                    <input
                      className="field"
                      inputMode="numeric"
                      value={keepaliveSec}
                      onChange={(e) => setKeepaliveSec(e.target.value)}
                      placeholder="30"
                    />
                  </label>

                  <label className="host-field">
                    <span>Durable session reattach (T4)</span>
                    <select
                      className="field"
                      value={multiplexer}
                      onChange={(e) => setMultiplexer(e.target.value as HostMultiplexer)}
                    >
                      <option value="auto">Auto detect</option>
                      <option value="tmux">tmux</option>
                      <option value="zellij">zellij</option>
                      <option value="screen">screen</option>
                      <option value="none">None (plain shell)</option>
                    </select>
                  </label>
                </div>

                <label className="host-field">
                  <span>Startup snippet (draft only, reviewed before running)</span>
                  <textarea
                    className="editor host-notes"
                    rows={2}
                    value={startupSnippet}
                    onChange={(e) => setStartupSnippet(e.target.value)}
                    placeholder="cd /srv/app && git status -s"
                  />
                </label>

                <div className="host-section-block">
                  <div className="host-env-head">
                    <span className="host-block-label">Environment variables (non-secret)</span>
                    <button
                      type="button"
                      className="cat-ghost-btn"
                      onClick={() => setEnvVars((prev) => [...prev, { key: '', value: '' }])}
                    >
                      <Plus size={12} />
                      Add variable
                    </button>
                  </div>
                  {envVars.length === 0 ? (
                    <p className="text-xs text-muted">
                      No custom environment variables configured. Do not enter secret tokens here.
                    </p>
                  ) : (
                    <div className="host-env-list">
                      {envVars.map((row, index) => (
                        <div key={index} className="host-env-row">
                          <input
                            className="field"
                            placeholder="KEY"
                            aria-label="Environment variable key"
                            value={row.key}
                            onChange={(e) => updateEnvRow(index, { key: e.target.value })}
                          />
                          <input
                            className="field"
                            placeholder="value"
                            aria-label="Environment variable value"
                            value={row.value}
                            onChange={(e) => updateEnvRow(index, { value: e.target.value })}
                          />
                          <button
                            type="button"
                            className="icon-button"
                            aria-label="Remove variable"
                            onClick={() =>
                              setEnvVars((prev) => prev.filter((_, i) => i !== index))
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {section === 'safety' && (
              <>
                <div className="host-modal-grid">
                  <label className="host-field">
                    <span>Command firewall posture (#1)</span>
                    <select
                      className="field"
                      value={firewallOverride}
                      onChange={(e) =>
                        setFirewallOverride(e.target.value as HostFirewallOverride)
                      }
                    >
                      <option value="inherit">
                        Inherit category ({guardLevelLabel(selectedCategory.guardLevel)})
                      </option>
                      <option value="strict">Armed (strict confirmation + alias check)</option>
                      <option value="warn">Caution (warn on critical commands)</option>
                      <option value="open">Open (standard paste shield only)</option>
                    </select>
                  </label>

                  <label className="host-field">
                    <span>Dead-man's switch rollback (#2)</span>
                    <select
                      className="field"
                      value={deadmanSec}
                      onChange={(e) => setDeadmanSec(e.target.value)}
                    >
                      <option value="0">Off</option>
                      <option value="30">30 seconds</option>
                      <option value="60">60 seconds (recommended)</option>
                      <option value="120">120 seconds</option>
                    </select>
                  </label>
                </div>

                <label className="host-toggle-card">
                  <input
                    type="checkbox"
                    checked={passiveRadar}
                    onChange={(e) => setPassiveRadar(e.target.checked)}
                  />
                  <span>
                    <strong>Passive drift & expiry radar (#14)</strong>
                    <small>
                      Zero-agent checks on connect for expiring SSL certs, high disk/inode usage,
                      and pending reboot flags.
                    </small>
                  </span>
                </label>

                <label className="host-toggle-card">
                  <input
                    type="checkbox"
                    checked={startRedacted}
                    onChange={(e) => setStartRedacted(e.target.checked)}
                  />
                  <span>
                    <strong>Start in share-screen redaction mode (#3)</strong>
                    <small>
                      Automatically mask API keys, JWTs, .env values, and sensitive IPs when opening
                      this host.
                    </small>
                  </span>
                </label>

                <div className="host-info-banner">
                  <ShieldCheck size={15} />
                  <span>
                    Borrow My Access (#15) read-only TTL sharing can be generated per live session
                    later without ever exposing your SSH key or password.
                  </span>
                </div>
              </>
            )}

            {error && (
              <p className="host-modal-error" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="host-sheet-foot">
            <span className="host-sheet-foot-note">
              Preview only (tiphys.preview-hosts.v1). Separate from ~/.ssh/config and tiphys-store.
            </span>
            <div className="host-modal-actions-inline">
              <button type="button" className="action" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="primary-button">
                {isEditing ? 'Save changes' : 'Add host'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
