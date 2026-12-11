import { useFg } from './Fg';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'home' | 'food' | 'camera' | 'records' | 'watch' | 'bell' | 'back' | 'close'
  | 'arrow' | 'chevron' | 'plus' | 'minus' | 'drop' | 'check' | 'refresh' | 'user' | 'spark' | 'search' | 'scale' | 'flame' | 'target'
  | 'trophy' | 'chart' | 'trash' | 'shield' | 'folder' | 'star' | 'gift' | 'calendar'
  | 'clock' | 'image' | 'heart' | 'github' | 'moon' | 'sun' | 'bolt' | 'link' | 'info' | 'leaf' | 'phone' | 'pen' | 'battery' | 'smile' | 'meh' | 'frown';

const paths: Record<IconName, React.ReactNode> = {
  home: <Path d="M3 11l9-7 9 7v9H15v-6H9v6H3z" />,
  food: <Path d="M7 3v18M5 3v5a2 2 0 0 0 4 0V3M17 21V3c-2 0-3 3-3 6s1 4 3 4" />,
  camera: (<><Path d="M4 8h3l2-3h6l2 3h3v11H4z" /><Circle cx="12" cy="13" r="3.5" /></>),
  records: <Path d="M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h4" />,
  watch: (<><Rect x="7" y="6" width="10" height="12" rx="3" /><Path d="M9 6l1-3h4l1 3M9 18l1 3h4l1-3" /></>),
  bell: <Path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />,
  back: <Path d="M15 5l-7 7 7 7" />,
  close: <Path d="M6 6l12 12M18 6L6 18" />,
  arrow: <Path d="M5 12h14M13 6l6 6-6 6" />,
  chevron: <Path d="M9 5l7 7-7 7" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  minus: <Path d="M5 12h14" />,
  drop: <Path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" />,
  check: <Path d="M5 12l5 5 9-10" />,
  refresh: <Path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5" />,
  user: (<><Circle cx="12" cy="8" r="4" /><Path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>),
  spark: <Path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />,
  search: (<><Circle cx="11" cy="11" r="6.5" /><Path d="M16 16l4.5 4.5" /></>),
  scale: (<><Rect x="4" y="4" width="16" height="16" rx="4" /><Path d="M9 10a3 3 0 0 1 6 0M12 10l1.5-2" /></>),
  flame: <Path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 0 2 1 3 2 3 0-3-1-5 1-8z" />,
  target: (<><Circle cx="12" cy="12" r="8" /><Circle cx="12" cy="12" r="4" /><Circle cx="12" cy="12" r="0.8" /></>),
  trophy: <Path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8 20h8M9.5 17h5" />,
  chart: <Path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6" />,
  trash: <Path d="M4 7h16M10 3h4M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  shield: <Path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4" />,
  folder: <Path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  star: <Path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  gift: <Path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1-3-5-4-5-1.5S12 7 12 7zM12 7c1-3 5-4 5-1.5S12 7 12 7z" />,
  calendar: (<><Rect x="4" y="5" width="16" height="15" rx="3" /><Path d="M4 10h16M8 3v4M16 3v4" /></>),
  clock: (<><Circle cx="12" cy="12" r="8.5" /><Path d="M12 7.5V12l3 2" /></>),
  image: (<><Rect x="3.5" y="4.5" width="17" height="15" rx="3" /><Circle cx="9" cy="10" r="1.8" /><Path d="M4 17l4.5-4.5 3.5 3.5 2.5-2.5L20 18" /></>),
  heart: <Path d="M12 19.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 6.8a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10-7.5 10z" />,
  github: <Path d="M9 19c-4 1.3-4-2-5.5-2.5M14.5 21v-3.3c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.3 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.3 3 5.3 3.3 5.3 3.3a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.7c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />,
  moon: <Path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" />,
  sun: (<><Circle cx="12" cy="12" r="4" /><Path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></>),
  bolt: <Path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z" />,
  link: <Path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  info: (<><Circle cx="12" cy="12" r="8.5" /><Path d="M12 11v5M12 8v.01" /></>),
  leaf: <Path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l7-7" />,
  phone: (<><Rect x="7" y="2.5" width="10" height="19" rx="2.5" /><Path d="M11 18.5h2" /></>),
  pen: <Path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  battery: (<><Rect x="3" y="7" width="16" height="10" rx="2.5" /><Path d="M21 10.5v3M6 10v4M9 10v4" /></>),
  smile: (<><Circle cx="12" cy="12" r="8.5" /><Path d="M8.5 14a4 4 0 0 0 7 0M9 9.5v.5M15 9.5v.5" /></>),
  meh: (<><Circle cx="12" cy="12" r="8.5" /><Path d="M8.5 15h7M9 9.5v.5M15 9.5v.5" /></>),
  frown: (<><Circle cx="12" cy="12" r="8.5" /><Path d="M8.5 16a4 4 0 0 1 7 0M9 9.5v.5M15 9.5v.5" /></>),
};

export function Icon({ name, size = 22, color: colorProp, stroke = 1.8 }: { name: IconName; size?: number; color?: string; stroke?: number }) {
  const fallback = useFg();
  const color = colorProp ?? fallback;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </Svg>
  );
}
