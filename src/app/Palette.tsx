import { useState } from 'react';
import { Search } from '@/shared/icons';
import type { NavSectionId, PreviewHost } from '@/shared/types';
import { demoHosts } from '@/shared/preview';
import { pages, ids, modifier } from './navigation';
export function Palette({
  sessionsOnly,
  onOpen,
  onPick,
  close,
}: {
  sessionsOnly: boolean;
  onOpen: (id: NavSectionId) => void;
  onPick: (host: PreviewHost) => void;
  close: () => void;
}) {
  const [q, set] = useState('');
  const [active, focus] = useState(0);
  const needle = q.trim().toLowerCase();
  const refQuery = /^(?:#|[htfnapx])\d+$/.test(needle);
  const results = [
    ...demoHosts.map((h) => ({
      title: h.alias,
      detail: h.group,
      terms: h.address,
      run: () => onPick(h),
    })),
    ...(sessionsOnly ? [] : ids).map((id) => {
      const [detail, title, tags, ref] = pages[id];
      return { title, detail, terms: tags + ' ' + ref, run: () => onOpen(id) };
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
            <button id={'item-' + i} key={item.title} data-active={active === i} onClick={item.run}>
              {item.title}
              <span>{item.detail}</span>
            </button>
          ))}
          {!results.length && <p className="p-4 text-muted">No matches</p>}
        </div>
        <small>
          {sessionsOnly
            ? 'Demo hosts only. No live connection.'
            : 'Search by name or feature ID, e.g. F1 or #11'}
          <span className="ml-auto">{modifier} K</span>
        </small>
      </div>
    </div>
  );
}
