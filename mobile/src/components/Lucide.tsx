// The Lucide icons the app uses, imported one by one so the bundle carries only these.
import Activity from 'lucide-react-native/icons/activity';
import Apple from 'lucide-react-native/icons/apple';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import BatteryMedium from 'lucide-react-native/icons/battery-medium';
import Bell from 'lucide-react-native/icons/bell';
import Brain from 'lucide-react-native/icons/brain';
import CakeSlice from 'lucide-react-native/icons/cake-slice';
import Calendar from 'lucide-react-native/icons/calendar';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Camera from 'lucide-react-native/icons/camera';
import Candy from 'lucide-react-native/icons/candy';
import ChartNoAxesColumn from 'lucide-react-native/icons/chart-no-axes-column';
import Check from 'lucide-react-native/icons/check';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ClipboardList from 'lucide-react-native/icons/clipboard-list';
import Clock from 'lucide-react-native/icons/clock';
import Coffee from 'lucide-react-native/icons/coffee';
import Compass from 'lucide-react-native/icons/compass';
import Cookie from 'lucide-react-native/icons/cookie';
import Drumstick from 'lucide-react-native/icons/drumstick';
import Droplet from 'lucide-react-native/icons/droplet';
import Dumbbell from 'lucide-react-native/icons/dumbbell';
import Egg from 'lucide-react-native/icons/egg';
import Fish from 'lucide-react-native/icons/fish';
import Flame from 'lucide-react-native/icons/flame';
import FlaskConical from 'lucide-react-native/icons/flask-conical';
import Folder from 'lucide-react-native/icons/folder';
import Footprints from 'lucide-react-native/icons/footprints';
import Frown from 'lucide-react-native/icons/frown';
import Gauge from 'lucide-react-native/icons/gauge';
import Gift from 'lucide-react-native/icons/gift';
import Heart from 'lucide-react-native/icons/heart';
import HeartPulse from 'lucide-react-native/icons/heart-pulse';
import Hourglass from 'lucide-react-native/icons/hourglass';
import House from 'lucide-react-native/icons/house';
import Image from 'lucide-react-native/icons/image';
import Info from 'lucide-react-native/icons/info';
import Leaf from 'lucide-react-native/icons/leaf';
import Link from 'lucide-react-native/icons/link';
import Lock from 'lucide-react-native/icons/lock';
import Medal from 'lucide-react-native/icons/medal';
import Meh from 'lucide-react-native/icons/meh';
import Minus from 'lucide-react-native/icons/minus';
import Moon from 'lucide-react-native/icons/moon';
import NotebookPen from 'lucide-react-native/icons/notebook-pen';
import Pen from 'lucide-react-native/icons/pen';
import PiggyBank from 'lucide-react-native/icons/piggy-bank';
import Plus from 'lucide-react-native/icons/plus';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Scale from 'lucide-react-native/icons/scale';
import ScanLine from 'lucide-react-native/icons/scan-line';
import Search from 'lucide-react-native/icons/search';
import Settings2 from 'lucide-react-native/icons/settings-2';
import Shield from 'lucide-react-native/icons/shield';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Smile from 'lucide-react-native/icons/smile';
import Soup from 'lucide-react-native/icons/soup';
import Sparkles from 'lucide-react-native/icons/sparkles';
import Star from 'lucide-react-native/icons/star';
import Sun from 'lucide-react-native/icons/sun';
import Sunrise from 'lucide-react-native/icons/sunrise';
import Target from 'lucide-react-native/icons/target';
import Trash2 from 'lucide-react-native/icons/trash-2';
import TrendingDown from 'lucide-react-native/icons/trending-down';
import TrendingUp from 'lucide-react-native/icons/trending-up';
import Trophy from 'lucide-react-native/icons/trophy';
import User from 'lucide-react-native/icons/user';
import UtensilsCrossed from 'lucide-react-native/icons/utensils-crossed';
import Utensils from 'lucide-react-native/icons/utensils';
import Watch from 'lucide-react-native/icons/watch';
import Wheat from 'lucide-react-native/icons/wheat';
import Wind from 'lucide-react-native/icons/wind';
import X from 'lucide-react-native/icons/x';
import Zap from 'lucide-react-native/icons/zap';

export const LU = {
  Activity, Apple, ArrowRight, BatteryMedium, Bell, Brain, CakeSlice, Calendar, CalendarDays, Camera, Candy, ChartNoAxesColumn,
  Check, ChevronLeft, ChevronRight, ClipboardList, Clock, Coffee, Compass, Cookie, Drumstick, Droplet, Dumbbell, Egg, Fish, Flame,
  FlaskConical, Folder, Footprints, Frown, Gauge, Gift, Heart, HeartPulse, Hourglass, House, Image, Info, Leaf, Link, Lock, Medal,
  Meh, Minus, Moon, NotebookPen, Pen, PiggyBank, Plus, RefreshCw, Scale, ScanLine, Search, Settings2, Shield, ShieldCheck,
  Smartphone, Smile, Soup, Sparkles, Star, Sun, Sunrise, Target, Trash2, TrendingDown, TrendingUp, Trophy, User, UtensilsCrossed,
  Utensils, Watch, Wheat, Wind, X, Zap,
};
export type LuName = keyof typeof LU;

/** A Lucide icon by name. Lucide's own 2 px line unless `stroke` says otherwise. */
export function Lu({ name, size = 22, color, stroke = 2 }: { name: LuName; size?: number; color: string; stroke?: number }) {
  const I = LU[name];
  // One stroke rule for every icon, set by its size, so they all look drawn with the same pen.
  // A heavier `stroke` (2.4 or more) asks for a touch more weight, e.g. for a selected tab.
  const w = size <= 18 ? 2 : size < 28 ? 1.75 : 1.5;
  return <I size={size} color={color} strokeWidth={stroke >= 2.4 ? w + 0.25 : w} />;
}
