import type { HostAuthMethod, HostProtocol } from '@/shared/types';

export interface ProtocolMeta {
  id: HostProtocol;
  label: string;
  group: 'Terminal' | 'File transfer' | 'Remote desktop';
  defaultPort: number | null;
  cleartext: boolean;
  usesUsername: boolean;
  usesJumpHost: boolean;
  authMethods: HostAuthMethod[];
  defaultAuth: HostAuthMethod;
  summary: string;
}

export const PROTOCOLS: ProtocolMeta[] = [
  {
    id: 'ssh',
    label: 'SSH',
    group: 'Terminal',
    defaultPort: 22,
    cleartext: false,
    usesUsername: true,
    usesJumpHost: true,
    authMethods: ['key', 'certificate', 'fido2', 'agent', 'password', 'interactive'],
    defaultAuth: 'key',
    summary: 'Encrypted shell with key isolation and jump-host routing.',
  },
  {
    id: 'mosh',
    label: 'Mosh',
    group: 'Terminal',
    defaultPort: 22,
    cleartext: false,
    usesUsername: true,
    usesJumpHost: true,
    authMethods: ['key', 'certificate', 'fido2', 'agent', 'password'],
    defaultAuth: 'key',
    summary: 'Roaming UDP session bootstrapped over SSH.',
  },
  {
    id: 'serial',
    label: 'Serial',
    group: 'Terminal',
    defaultPort: null,
    cleartext: false,
    usesUsername: false,
    usesJumpHost: false,
    authMethods: ['none'],
    defaultAuth: 'none',
    summary: 'Local console cable or USB-serial device.',
  },
  {
    id: 'telnet',
    label: 'Telnet',
    group: 'Terminal',
    defaultPort: 23,
    cleartext: true,
    usesUsername: true,
    usesJumpHost: false,
    authMethods: ['password', 'none'],
    defaultAuth: 'password',
    summary: 'Legacy unencrypted terminal protocol.',
  },
  {
    id: 'sftp',
    label: 'SFTP',
    group: 'File transfer',
    defaultPort: 22,
    cleartext: false,
    usesUsername: true,
    usesJumpHost: true,
    authMethods: ['key', 'certificate', 'fido2', 'agent', 'password'],
    defaultAuth: 'key',
    summary: 'SSH file transfer subsystem with atomic rename when supported.',
  },
  {
    id: 'scp',
    label: 'SCP',
    group: 'File transfer',
    defaultPort: 22,
    cleartext: false,
    usesUsername: true,
    usesJumpHost: true,
    authMethods: ['key', 'certificate', 'fido2', 'agent', 'password'],
    defaultAuth: 'key',
    summary: 'Simple SSH copy transport for legacy appliances.',
  },
  {
    id: 'ftp',
    label: 'FTP',
    group: 'File transfer',
    defaultPort: 21,
    cleartext: true,
    usesUsername: true,
    usesJumpHost: false,
    authMethods: ['password', 'none'],
    defaultAuth: 'password',
    summary: 'Unencrypted file transfer unless upgraded to FTPS/SFTP.',
  },
  {
    id: 'webdav',
    label: 'WebDAV',
    group: 'File transfer',
    defaultPort: 443,
    cleartext: false,
    usesUsername: true,
    usesJumpHost: false,
    authMethods: ['password', 'interactive', 'none'],
    defaultAuth: 'password',
    summary: 'HTTP(S) remote file collection.',
  },
  {
    id: 'smb',
    label: 'SMB',
    group: 'File transfer',
    defaultPort: 445,
    cleartext: false,
    usesUsername: true,
    usesJumpHost: false,
    authMethods: ['password', 'none'],
    defaultAuth: 'password',
    summary: 'Windows and Samba network file share.',
  },
  {
    id: 'rdp',
    label: 'RDP',
    group: 'Remote desktop',
    defaultPort: 3389,
    cleartext: false,
    usesUsername: true,
    usesJumpHost: true,
    authMethods: ['password', 'interactive'],
    defaultAuth: 'password',
    summary: 'Windows remote desktop session.',
  },
  {
    id: 'vnc',
    label: 'VNC',
    group: 'Remote desktop',
    defaultPort: 5900,
    cleartext: true,
    usesUsername: false,
    usesJumpHost: true,
    authMethods: ['password', 'none'],
    defaultAuth: 'password',
    summary: 'Framebuffer desktop (recommended only over SSH tunnel).',
  },
];

export const AUTH_METHODS: Record<
  HostAuthMethod,
  { label: string; short: string; hint: string; refLabel: string; refPlaceholder: string }
> = {
  key: {
    label: 'SSH Key (Ed25519 / RSA)',
    short: 'SSH Key',
    hint: 'Bind one explicit identity file or vault key ID to this host.',
    refLabel: 'Identity file or vault key ID',
    refPlaceholder: '~/.ssh/id_ed25519_prod',
  },
  certificate: {
    label: 'SSH Certificate',
    short: 'SSH Cert',
    hint: 'Short-lived user certificate signed by your SSH CA.',
    refLabel: 'Certificate path or CA alias',
    refPlaceholder: '~/.ssh/id_ed25519-cert.pub',
  },
  fido2: {
    label: 'FIDO2 / Security Key',
    short: 'FIDO2',
    hint: 'Hardware-backed sk-ssh-ed25519 or resident security key.',
    refLabel: 'Key handle or label',
    refPlaceholder: 'yubikey-5c-primary',
  },
  agent: {
    label: 'SSH Agent',
    short: 'Agent',
    hint: 'Query the local SSH agent filtered to a single pinned identity.',
    refLabel: 'Pinned fingerprint or comment',
    refPlaceholder: 'SHA256:... or prod-deploy',
  },
  password: {
    label: 'Password (Vault ref / prompt)',
    short: 'Password',
    hint: 'Stored in OS keyring or prompted on connect. Never saved in preview storage.',
    refLabel: 'Keyring reference (optional)',
    refPlaceholder: 'Ask on connect (leave blank) or keyring://alias',
  },
  interactive: {
    label: 'Keyboard-interactive / 2FA',
    short: '2FA / Kbd',
    hint: 'PAM challenge, SSO device code, or TOTP prompt on connect.',
    refLabel: 'TOTP or SSO profile label (optional)',
    refPlaceholder: 'totp://prod-pam (no seed secret)',
  },
  none: {
    label: 'None / Direct access',
    short: 'No auth',
    hint: 'No authentication step configured for this endpoint.',
    refLabel: '',
    refPlaceholder: '',
  },
};

export const SERIAL_BAUDS = [9600, 19200, 38400, 57600, 115200, 230400, 921600] as const;
export const ENCODINGS = ['UTF-8', 'ISO-8859-1', 'Windows-1252', 'Shift_JIS'] as const;

export function getProtocolMeta(id?: HostProtocol): ProtocolMeta {
  return PROTOCOLS.find((p) => p.id === (id ?? 'ssh')) ?? PROTOCOLS[0];
}

export function getAuthMeta(id?: HostAuthMethod) {
  return AUTH_METHODS[id ?? 'key'];
}

export function formatHostEndpoint(host: {
  address: string;
  user: string;
  port?: number;
  protocol?: HostProtocol;
  smbShare?: string;
}): string {
  const proto = getProtocolMeta(host.protocol);
  if (proto.id === 'serial') {
    return host.address;
  }
  const effectivePort = host.port ?? proto.defaultPort;
  const showPort = effectivePort !== null && effectivePort !== proto.defaultPort;
  const portSuffix = showPort ? ':' + effectivePort : '';
  const shareSuffix = proto.id === 'smb' && host.smbShare ? '/' + host.smbShare : '';
  if (!proto.usesUsername || !host.user.trim()) {
    return host.address + portSuffix + shareSuffix;
  }
  return host.user + '@' + host.address + portSuffix + shareSuffix;
}
