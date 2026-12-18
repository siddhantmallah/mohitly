import { useFg } from './Fg';
import Svg, { Path } from 'react-native-svg';
import { Lu, type LuName } from './Lucide';

export type IconName =
  | 'home' | 'food' | 'camera' | 'records' | 'watch' | 'bell' | 'back' | 'close'
  | 'arrow' | 'chevron' | 'plus' | 'minus' | 'drop' | 'check' | 'refresh' | 'user' | 'spark' | 'search' | 'scale' | 'flame' | 'target'
  | 'trophy' | 'chart' | 'trash' | 'shield' | 'folder' | 'star' | 'gift' | 'calendar'
  | 'clock' | 'image' | 'heart' | 'github' | 'moon' | 'sun' | 'bolt' | 'link' | 'info' | 'leaf' | 'phone' | 'pen' | 'battery' | 'smile' | 'meh' | 'frown';

// Each name maps to a Lucide icon. GitHub is the one brand mark Lucide no longer ships, so it keeps a path.
const LUCIDE: Record<Exclude<IconName, 'github'>, LuName> = {
  home: 'House', food: 'Utensils', camera: 'Camera', records: 'ClipboardList', watch: 'Watch', bell: 'Bell', back: 'ChevronLeft',
  close: 'X', arrow: 'ArrowRight', chevron: 'ChevronRight', plus: 'Plus', minus: 'Minus', drop: 'Droplet', check: 'Check',
  refresh: 'RefreshCw', user: 'User', spark: 'Info', search: 'Search', scale: 'Scale', flame: 'Flame', target: 'Target',
  trophy: 'Trophy', chart: 'ChartNoAxesColumn', trash: 'Trash2', shield: 'ShieldCheck', folder: 'Folder', star: 'Star', gift: 'Gift',
  calendar: 'Calendar', clock: 'Clock', image: 'Image', heart: 'Heart', moon: 'Moon', sun: 'Sun', bolt: 'Zap', link: 'Link',
  info: 'Info', leaf: 'Leaf', phone: 'Smartphone', pen: 'Pen', battery: 'BatteryMedium', smile: 'Smile', meh: 'Meh', frown: 'Frown',
};

export function Icon({ name, size = 22, color: colorProp, stroke = 2 }: { name: IconName; size?: number; color?: string; stroke?: number }) {
  const fallback = useFg();
  const color = colorProp ?? fallback;
  if (name === 'github') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M9 19c-4 1.3-4-2-5.5-2.5M14.5 21v-3.3c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.3 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.3 3 5.3 3.3 5.3 3.3a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.7c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
      </Svg>
    );
  }
  // Lucide is drawn for a 2 px line; thin callers (1.8) keep about that weight.
  return <Lu name={LUCIDE[name]} size={size} color={color} stroke={stroke} />;
}
