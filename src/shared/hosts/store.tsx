import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { demoHosts } from '@/shared/preview';
import type { PreviewHost } from '@/shared/types';
import {
  PreviewHostsContext,
  type PreviewHostInput,
  type PreviewHostsContextValue,
} from './context';
import { getProtocolMeta } from './protocols';

const STORAGE_KEY = 'tiphys.preview-hosts.v1';

function cloneDemoHosts(): PreviewHost[] {
  return demoHosts.map((h) => ({ ...h }));
}

function isValidPreviewHost(value: unknown): value is PreviewHost {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<PreviewHost>;
  return (
    typeof item.id === 'string' &&
    item.id.trim().length > 0 &&
    typeof item.alias === 'string' &&
    item.alias.trim().length > 0 &&
    typeof item.address === 'string' &&
    item.address.trim().length > 0 &&
    typeof item.group === 'string' &&
    typeof item.user === 'string' &&
    typeof item.latency === 'number' &&
    Number.isFinite(item.latency) &&
    (item.port === undefined ||
      (typeof item.port === 'number' &&
        Number.isInteger(item.port) &&
        item.port >= 1 &&
        item.port <= 65535))
  );
}

function loadHosts(): PreviewHost[] {
  if (typeof window === 'undefined') {
    return cloneDemoHosts();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDemoHosts();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return cloneDemoHosts();
    return parsed.filter(isValidPreviewHost);
  } catch {
    return cloneDemoHosts();
  }
}

function slugifyHostId(alias: string, existingIds: Set<string>): string {
  const base =
    alias
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'host';
  if (!existingIds.has(base)) return base;
  let n = 2;
  while (existingIds.has(`${base}-${n}`)) {
    n += 1;
  }
  return `${base}-${n}`;
}

function normalizeHostInput(raw: PreviewHostInput): PreviewHostInput {
  const meta = getProtocolMeta(raw.protocol);
  const proxyJump = raw.proxyJump?.trim();
  const proxyHost = raw.proxyHost?.trim();
  const proxyCommand = raw.proxyCommand?.trim();
  const folder = raw.folder?.trim();
  const notes = raw.notes?.trim();
  const identityRef = raw.identityRef?.trim();
  const moshUdpRange = raw.moshUdpRange?.trim();
  const webdavPath = raw.webdavPath?.trim();
  const smbShare = raw.smbShare?.trim();
  const domain = raw.domain?.trim();
  const startupSnippet = raw.startupSnippet?.trim();
  const tags = raw.tags?.map((t) => t.trim()).filter(Boolean);
  const envVars = raw.envVars
    ?.map((entry) => ({ key: entry.key.trim(), value: entry.value }))
    .filter((entry) => entry.key.length > 0);
  const port =
    meta.defaultPort !== null && raw.port && raw.port !== meta.defaultPort ? raw.port : undefined;

  return {
    alias: raw.alias.trim(),
    address: raw.address.trim(),
    group: raw.group.trim() || 'Development',
    user: meta.usesUsername ? raw.user.trim() || 'deploy' : '',
    protocol: meta.id,
    ...(port ? { port } : {}),
    ...(folder ? { folder } : {}),
    ...(tags && tags.length > 0 ? { tags: [...new Set(tags)] } : {}),
    ...(notes ? { notes } : {}),
    ...(raw.authMethod ? { authMethod: raw.authMethod } : {}),
    ...(identityRef ? { identityRef } : {}),
    ...(raw.keyIsolation !== undefined ? { keyIsolation: raw.keyIsolation } : {}),
    ...(raw.fido2Touch ? { fido2Touch: raw.fido2Touch } : {}),
    ...(raw.agentForwarding ? { agentForwarding: true } : {}),
    ...(raw.hostKeyPolicy ? { hostKeyPolicy: raw.hostKeyPolicy } : {}),
    ...(raw.proxyKind && raw.proxyKind !== 'none' ? { proxyKind: raw.proxyKind } : {}),
    ...(proxyJump ? { proxyJump } : {}),
    ...(proxyHost ? { proxyHost } : {}),
    ...(raw.proxyPort ? { proxyPort: raw.proxyPort } : {}),
    ...(proxyCommand ? { proxyCommand } : {}),
    ...(meta.id === 'serial' && raw.serialBaud ? { serialBaud: raw.serialBaud } : {}),
    ...(meta.id === 'serial' && raw.serialDataBits ? { serialDataBits: raw.serialDataBits } : {}),
    ...(meta.id === 'mosh' && moshUdpRange ? { moshUdpRange } : {}),
    ...(meta.id === 'webdav' && webdavPath ? { webdavPath } : {}),
    ...(meta.id === 'webdav' && raw.webdavTls !== undefined ? { webdavTls: raw.webdavTls } : {}),
    ...(meta.id === 'smb' && smbShare ? { smbShare } : {}),
    ...((meta.id === 'smb' || meta.id === 'rdp') && domain ? { domain } : {}),
    ...(raw.encoding && raw.encoding !== 'UTF-8' ? { encoding: raw.encoding } : {}),
    ...(raw.backspace && raw.backspace !== 'default' ? { backspace: raw.backspace } : {}),
    ...(raw.keepaliveSec !== undefined && raw.keepaliveSec !== 30
      ? { keepaliveSec: raw.keepaliveSec }
      : {}),
    ...(raw.multiplexer && raw.multiplexer !== 'auto' ? { multiplexer: raw.multiplexer } : {}),
    ...(startupSnippet ? { startupSnippet } : {}),
    ...(envVars && envVars.length > 0 ? { envVars } : {}),
    ...(raw.firewallOverride && raw.firewallOverride !== 'inherit'
      ? { firewallOverride: raw.firewallOverride }
      : {}),
    ...(raw.deadmanSec !== undefined && raw.deadmanSec !== 60 ? { deadmanSec: raw.deadmanSec } : {}),
    ...(raw.passiveRadar === false ? { passiveRadar: false } : {}),
    ...(raw.startRedacted ? { startRedacted: true } : {}),
  };
}

export function PreviewHostsProvider({ children }: { children: ReactNode }) {
  const [hosts, setHosts] = useState<PreviewHost[]>(() => loadHosts());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(hosts));
    } catch {
      // Ignore storage quota or private-mode errors in preview UI.
    }
  }, [hosts]);

  const value = useMemo<PreviewHostsContextValue>(() => {
    return {
      hosts,
      addHost: (rawInput) => {
        const input = normalizeHostInput(rawInput);
        const existingIds = new Set(hosts.map((h) => h.id));
        const created: PreviewHost = {
          id: slugifyHostId(input.alias, existingIds),
          ...input,
          latency: 0,
        };
        setHosts((prev) => {
          const ids = new Set(prev.map((h) => h.id));
          const uniqueId = ids.has(created.id) ? slugifyHostId(input.alias, ids) : created.id;
          return [...prev, { ...created, id: uniqueId }];
        });
        return created;
      },
      updateHost: (id, rawInput) => {
        const input = normalizeHostInput(rawInput);
        setHosts((prev) =>
          prev.map((h) =>
            h.id === id
              ? {
                  id: h.id,
                  latency: h.latency,
                  ...input,
                }
              : h,
          ),
        );
      },
      removeHost: (id) => {
        setHosts((prev) => prev.filter((h) => h.id !== id));
      },
      resetHosts: () => {
        setHosts(cloneDemoHosts());
      },
    };
  }, [hosts]);

  return <PreviewHostsContext.Provider value={value}>{children}</PreviewHostsContext.Provider>;
}
