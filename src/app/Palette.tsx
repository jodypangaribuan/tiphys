import { useState } from 'react';
import { useCustomization } from '@/shared/customization';
import { usePreviewHosts } from '@/shared/hosts';
import { Search } from '@/shared/icons';
import type { NavSectionId, PreviewHost } from '@/shared/types';
import { pages, ids, modifier } from './navigation';
export function Palette({
  sessionsOnly,
  onOpen,
  onPick,
  onNewHost,
  close,
}: {
  sessionsOnly: boolean;
  onOpen: (id: NavSectionId) => void;
  onPick: (host: PreviewHost) => void;
  onNewHost: () => void;
  close: () => void;
}) {
  const { hosts } = usePreviewHosts();
  const { getCategoryForHost } = useCustomization();
  const [q, set] = useState('');
  const [active, focus] = useState(0);
  const needle = q.trim().toLowerCase();
  const refQuery = /^(?:#|[htfnapx])\d+$/.test(needle);
  const results = [
    ...hosts.map((h) => {
      const category = getCategoryForHost(h);
      return {
        key: 'host:' + h.id,
        title: h.alias,
        detail: category.name,
        terms: h.address + ' ' + h.user,
        run: () => onPick(h),
      };
    }),
    ...(sessionsOnly ? [] : ids).map((id) => {
      const [detail, title, tags, ref] = pages[id];
      return {
        key: 'page:' + id,
        title,
        detail,
        terms: tags + ' ' + ref,
        run: () => onOpen(id),
      };
    }),
  ].filter((item) =>
    refQuery
      ? item.terms.toLowerCase().split(' ').includes(needle)
      : needle
          .split(/\s+/)
          .every((word) =>
            (item.title + ' ' + item.detail + ' ' + item.terms).toLowerCase().includes(word),
          ),
  );
  const label = sessionsOnly ? 'Select a preview host' : 'Find a host or tool';
  return (
    <div className="shade" onClick={close}>
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
      >
        <label>
          <Search width={17} height={17} />
          <input
            autoFocus
            placeholder={label}
            aria-label={label}
            value={q}
            onChange={(e) => {
              set(e.target.value);
              focus(0);
              document.getElementById('item-0')?.scrollIntoView({ block: 'nearest' });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') results[active]?.run();
              if (['ArrowUp', 'ArrowDown'].includes(e.key) && results.length) {
                e.preventDefault();
                const index =
                  (active + (e.key === 'ArrowUp' ? -1 : 1) + results.length) % results.length;
                focus(index);
                document.getElementById('item-' + index)?.scrollIntoView({ block: 'nearest' });
              }
            }}
          />
          <button onClick={close}>
            <kbd>Esc</kbd>
          </button>
        </label>
        <div>
          {results.map((item, i) => (
            <button id={'item-' + i} key={item.key} data-active={active === i} onClick={item.run}>
              {item.title}
              <span>{item.detail}</span>
            </button>
          ))}
          {!results.length && <p className="p-4 text-muted">No matches</p>}
        </div>
        <small>
          <span>
            {sessionsOnly
              ? 'Preview hosts only. No live connection.'
              : 'Search by name or feature ID, e.g. F1 or #11'}
          </span>
          <button
            type="button"
            className="ml-auto text-(--link) hover:underline"
            onClick={onNewHost}
          >
            + New host
          </button>
          <span>{modifier} K</span>
        </small>
      </div>
    </div>
  );
}
