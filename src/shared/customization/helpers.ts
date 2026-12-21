export type GuardLevel = 'strict' | 'warn' | 'open';

export interface HostCategory {
  id: string;
  name: string;
  color: string;
  guardLevel: GuardLevel;
}

export interface CustomizationState {
  accent: string;
  categories: HostCategory[];
  hostCategories: Record<string, string>;
  hostColors: Record<string, string>;
}

export const STORAGE_KEY = 'tiphys.customization.v1';

export const ACCENT_PRESETS = [
  { name: 'Ember', color: '#ff5800' },
  { name: 'Cobalt', color: '#3b82f6' },
  { name: 'Teal', color: '#14b8a6' },
  { name: 'Emerald', color: '#22c55e' },
  { name: 'Iris', color: '#8b5cf6' },
  { name: 'Rose', color: '#ec4899' },
] as const;

export const COLOR_SWATCHES = [
  '#ff5800',
  '#e6ca82',
  '#79d687',
  '#5aa9ff',
  '#a78bfa',
  '#f472b6',
  '#2dd4bf',
  '#7c8089',
] as const;

export const DEFAULT_CATEGORIES: HostCategory[] = [
  { id: 'production', name: 'Production', color: '#ff5800', guardLevel: 'strict' },
  { id: 'staging', name: 'Staging', color: '#e6ca82', guardLevel: 'warn' },
  { id: 'development', name: 'Development', color: '#6e727a', guardLevel: 'open' },
];

export const DEFAULT_HOST_CATEGORY_MAP: Record<string, string> = {
  'web-prod-01': 'production',
  'web-prod-02': 'production',
  'db-primary': 'production',
  'redis-01': 'production',
  'api-staging': 'staging',
  'worker-staging': 'staging',
  'dev-box': 'development',
  'docker-lab': 'development',
};

export function createInitialState(): CustomizationState {
  return {
    accent: '#ff5800',
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    hostCategories: { ...DEFAULT_HOST_CATEGORY_MAP },
    hostColors: {},
  };
}

export function loadState(): CustomizationState {
  if (typeof window === 'undefined') {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<CustomizationState>;
    const categories =
      Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories.filter(
            (c): c is HostCategory =>
              Boolean(c) &&
              typeof c.id === 'string' &&
              typeof c.name === 'string' &&
              typeof c.color === 'string' &&
              (c.guardLevel === 'strict' || c.guardLevel === 'warn' || c.guardLevel === 'open'),
          )
        : DEFAULT_CATEGORIES.map((c) => ({ ...c }));

    if (categories.length === 0) {
      return createInitialState();
    }

    return {
      accent:
        typeof parsed.accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.accent)
          ? parsed.accent
          : '#ff5800',
      categories,
      hostCategories:
        parsed.hostCategories && typeof parsed.hostCategories === 'object'
          ? { ...parsed.hostCategories }
          : { ...DEFAULT_HOST_CATEGORY_MAP },
      hostColors:
        parsed.hostColors && typeof parsed.hostColors === 'object' ? { ...parsed.hostColors } : {},
    };
  } catch {
    return createInitialState();
  }
}

export function slugifyCategoryId(name: string, existingIds: Set<string>): string {
  const base =
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'category';
  if (!existingIds.has(base)) return base;
  let n = 2;
  while (existingIds.has(`${base}-${n}`)) {
    n += 1;
  }
  return `${base}-${n}`;
}

export function guardLevelLabel(level: GuardLevel): string {
  if (level === 'strict') return 'Armed';
  if (level === 'warn') return 'Caution';
  return 'Open';
}

export function guardLevelDescription(level: GuardLevel): string {
  if (level === 'strict') return 'Firewall armed';
  if (level === 'warn') return 'Warn on critical';
  return 'Standard';
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `rgba(110, 114, 122, ${alpha})`;
  }
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getOwnValue(map: Record<string, string>, key: string): string | undefined {
  return Object.hasOwn(map, key) ? map[key] : undefined;
}

export function getContrastingTextColor(hex: string): string {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#ffffff';
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.4 ? '#111214' : '#ffffff';
}

export function lightenHex(hex: string, amount: number): string {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#ff995b';
  const r = Math.min(255, Math.round(Number.parseInt(clean.slice(0, 2), 16) + 255 * amount));
  const g = Math.min(255, Math.round(Number.parseInt(clean.slice(2, 4), 16) + 255 * amount));
  const b = Math.min(255, Math.round(Number.parseInt(clean.slice(4, 6), 16) + 255 * amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}
