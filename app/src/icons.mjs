import {
  Activity,
  Apple,
  ArrowLeft,
  Bell,
  BellRing,
  BookOpen,
  Calendar,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Cloud,
  Coffee,
  CookingPot,
  Download,
  Droplets,
  Dumbbell,
  Ellipsis,
  ExternalLink,
  Filter,
  Flame,
  HeartPulse,
  House,
  Info,
  LogOut,
  Minus,
  Pencil,
  Pill,
  Play,
  Plus,
  RefreshCw,
  Ruler,
  Salad,
  Search,
  Settings,
  ShieldCheck,
  SkipForward,
  Smartphone,
  Timer,
  Trash2,
  Utensils,
  X,
} from 'lucide';

const REGISTRY = {
  activity: Activity,
  apple: Apple,
  'arrow-left': ArrowLeft,
  bell: Bell,
  'bell-ring': BellRing,
  'book-open': BookOpen,
  calendar: Calendar,
  'calendar-clock': CalendarClock,
  'calendar-days': CalendarDays,
  check: Check,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'clipboard-list': ClipboardList,
  cloud: Cloud,
  coffee: Coffee,
  'cooking-pot': CookingPot,
  download: Download,
  droplets: Droplets,
  dumbbell: Dumbbell,
  ellipsis: Ellipsis,
  'external-link': ExternalLink,
  filter: Filter,
  flame: Flame,
  'heart-pulse': HeartPulse,
  house: House,
  info: Info,
  'log-out': LogOut,
  minus: Minus,
  pencil: Pencil,
  pill: Pill,
  play: Play,
  plus: Plus,
  'refresh-cw': RefreshCw,
  ruler: Ruler,
  salad: Salad,
  search: Search,
  settings: Settings,
  'shield-check': ShieldCheck,
  'skip-forward': SkipForward,
  smartphone: Smartphone,
  timer: Timer,
  'trash-2': Trash2,
  utensils: Utensils,
  x: X,
};

const CACHE = new Map();

function escAttr(v) {
  return String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function renderNode([tag, attrs]) {
  const attrStr = Object.entries(attrs || {})
    .map(([k, v]) => `${k}="${escAttr(v)}"`)
    .join(' ');
  return `<${tag} ${attrStr}/>`;
}

/**
 * Renders a memoized inline Lucide SVG string directly (zero DOM scan, zero icon flash).
 */
export function ic(name, size = 16) {
  const cacheKey = `${name}:${size}`;
  const cached = CACHE.get(cacheKey);
  if (cached) return cached;

  const nodes = REGISTRY[name];
  if (!nodes) return '';
  const inner = nodes.map(renderNode).join('');
  const svg = `<svg class="lucide lucide-${escAttr(name)}" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  CACHE.set(cacheKey, svg);
  return svg;
}
