import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import {
  ACCENT_PRESETS,
  COLOR_SWATCHES,
  type GuardLevel,
  getOwnValue,
  useCustomization,
} from '@/shared/customization';
import { formatHostEndpoint, usePreviewHosts } from '@/shared/hosts';

export function AppearancePanel() {
  const { hosts } = usePreviewHosts();
  const {
    state,
    setAccent,
    addCategory,
    updateCategory,
    removeCategory,
    assignHostCategory,
    setHostColor,
    getCategoryForHost,
    getColorForHost,
    resetAll,
  } = useCustomization();

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<string>(COLOR_SWATCHES[3]);
  const [newGuard, setNewGuard] = useState<GuardLevel>('warn');

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const cat of state.categories) {
      map[cat.id] = 0;
    }
    for (const h of hosts) {
      const cat = getCategoryForHost(h);
      map[cat.id] = (map[cat.id] ?? 0) + 1;
    }
    return map;
  }, [hosts, state, getCategoryForHost]);

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newName.trim()) return;
    addCategory(newName, newColor, newGuard);
    setNewName('');
  };

  return (
    <div className="flex flex-col gap-4">
      <section className="theme-card">
        <div className="theme-card-head">
          <div>
            <h3>App accent</h3>
            <p>Changes the active highlight across the entire workspace live.</p>
          </div>
          <button type="button" className="cat-ghost-btn" onClick={resetAll}>
            <RotateCcw size={13} />
            Reset all
          </button>
        </div>

        <div className="accent-row">
          {ACCENT_PRESETS.map((preset) => (
            <button
              key={preset.color}
              type="button"
              className="accent-chip"
              aria-pressed={state.accent.toLowerCase() === preset.color.toLowerCase()}
              onClick={() => setAccent(preset.color)}
            >
              <i className="accent-dot" style={{ background: preset.color }} aria-hidden="true" />
              {preset.name}
            </button>
          ))}
          <input
            type="color"
            className="cat-color-input"
            aria-label="Custom app accent color"
            value={state.accent}
            onChange={(e) => setAccent(e.target.value)}
          />
        </div>
      </section>

      <section className="theme-card">
        <div className="theme-card-head">
          <div>
            <h3>Host categories</h3>
            <p>Create, rename, recolor, tune guardrail posture, or remove categories.</p>
          </div>
        </div>

        <div className="cat-list">
          {state.categories.map((cat) => (
            <div key={cat.id} className="cat-row">
              <input
                type="color"
                className="cat-color-input"
                aria-label={'Color for ' + cat.name}
                value={cat.color}
                onChange={(e) => updateCategory(cat.id, { color: e.target.value })}
              />
              <input
                type="text"
                className="field cat-name-input"
                aria-label={'Name for ' + cat.name}
                value={cat.name}
                onChange={(e) => updateCategory(cat.id, { name: e.target.value })}
              />
              <select
                className="field cat-guard-select"
                aria-label={'Guardrail level for ' + cat.name}
                value={cat.guardLevel}
                onChange={(e) =>
                  updateCategory(cat.id, { guardLevel: e.target.value as GuardLevel })
                }
              >
                <option value="strict">Armed (strict)</option>
                <option value="warn">Caution (warn)</option>
                <option value="open">Open (standard)</option>
              </select>
              <span className="cat-count">{counts[cat.id] ?? 0} host</span>
              <button
                type="button"
                className="icon-button"
                disabled={state.categories.length <= 1}
                title={
                  state.categories.length <= 1
                    ? 'Keep at least one category'
                    : 'Remove ' + cat.name
                }
                aria-label={'Remove ' + cat.name}
                onClick={() => removeCategory(cat.id)}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <form className="cat-add-form" onSubmit={handleAdd}>
          <input
            type="color"
            className="cat-color-input"
            aria-label="New category color"
            value={newColor}
            onChange={(e) => setNewColor(e.target.value)}
          />
          <input
            type="text"
            className="field flex-1"
            placeholder="New category (e.g. Client A, Homelab)"
            aria-label="New category name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <select
            className="field cat-guard-select"
            aria-label="New category guardrail level"
            value={newGuard}
            onChange={(e) => setNewGuard(e.target.value as GuardLevel)}
          >
            <option value="strict">Armed (strict)</option>
            <option value="warn">Caution (warn)</option>
            <option value="open">Open (standard)</option>
          </select>
          <button type="submit" className="cat-add-btn" disabled={!newName.trim()}>
            <Plus size={14} />
            Add
          </button>
        </form>
      </section>

      <section className="theme-card">
        <div className="theme-card-head">
          <div>
            <h3>Per-host category & color</h3>
            <p>Assign any host to a custom category or override its individual accent color.</p>
          </div>
        </div>

        <div className="host-theme-list">
          {!hosts.length ? (
            <p className="py-3 text-xs text-muted">No hosts yet. Add one in Host inventory.</p>
          ) : (
            hosts.map((h) => {
              const cat = getCategoryForHost(h);
              const color = getColorForHost(h);
              const hasOverride = getOwnValue(state.hostColors, h.id) !== undefined;
              return (
                <div key={h.id} className="host-theme-row">
                  <div className="host-theme-label">
                    <i
                      className="host-theme-rail"
                      style={{ background: color }}
                      aria-hidden="true"
                    />
                    <div>
                      <strong>{h.alias}</strong>
                      <span>{formatHostEndpoint(h)}</span>
                    </div>
                  </div>

                <select
                  className="field"
                  aria-label={'Category for ' + h.alias}
                  value={cat.id}
                  onChange={(e) => assignHostCategory(h.id, e.target.value)}
                >
                  {state.categories.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>

                <div className="host-swatches">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      className="swatch-dot"
                      aria-label={'Set ' + h.alias + ' color ' + swatch}
                      aria-pressed={color.toLowerCase() === swatch.toLowerCase()}
                      style={{ background: swatch }}
                      onClick={() => setHostColor(h.id, swatch)}
                    />
                  ))}
                  <input
                    type="color"
                    className="swatch-picker"
                    aria-label={'Custom color for ' + h.alias}
                    value={color}
                    onChange={(e) => setHostColor(h.id, e.target.value)}
                  />
                  {hasOverride && (
                    <button
                      type="button"
                      className="swatch-reset"
                      onClick={() => setHostColor(h.id, null)}
                    >
                      Auto
                    </button>
                  )}
                </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
