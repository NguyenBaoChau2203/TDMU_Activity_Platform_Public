import {
  School,
  Home,
  Bookmark,
  ShieldAlert,
  Search,
  Bell,
  BellRing,
  User,
  LogOut,
  LogIn,
  Shield,
  ClipboardList,
  Plus,
  CirclePlus,
  CheckCircle2,
  CircleCheckBig,
  AlertCircle,
  FileText,
  EyeOff,
  Eye,
  Database,
  Info,
  Compass,
  RotateCcw,
  Activity,
  X,
  CircleX,
  Filter,
  Calendar,
  MapPin,
  Clock,
  ExternalLink,
  ArrowRight,
  ArrowLeft,
  CalendarX,
  Building2,
  ChevronDown,
  ChevronUp,
  Heart,
  Image,
  FolderOpen,
  Presentation,
  Trophy,
  Check,
  LayoutGrid,
  Share2,
  Users,
  UserCheck,
  AlertTriangle,
  Sparkles,
  PartyPopper,
  Save,
  Trash2,
  Upload,
  LoaderCircle,
  Rocket,
  Gamepad2,
  Music,
  UsersRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import React from "react";

interface IconProps extends React.HTMLAttributes<HTMLSpanElement> {
  name: string;
}

interface LucideIconProps extends React.SVGProps<SVGSVGElement> {
  size?: string | number;
}

const iconMap: Record<string, React.ComponentType<LucideIconProps>> = {
  school: School,
  home: Home,
  bookmark: Bookmark,
  admin_panel_settings: ShieldAlert,
  search: Search,
  notifications: Bell,
  account_circle: User,
  logout: LogOut,
  login: LogIn,
  shield: Shield,
  content_paste: ClipboardList,
  add: Plus,
  add_circle: CirclePlus,
  add_business: Building2,
  check_circle: CheckCircle2,
  error: AlertCircle,
  edit_note: FileText,
  save: Save,
  delete: Trash2,
  cancel: CircleX,
  visibility_off: EyeOff,
  visibility: Eye,
  database: Database,
  info: Info,
  explore: Compass,
  rotate_left: RotateCcw,
  local_activity: Activity,
  close: X,
  filter_list: Filter,
  filter_alt: Filter,
  calendar_today: Calendar,
  location_on: MapPin,
  schedule: Clock,
  open_in_new: ExternalLink,
  arrow_forward: ArrowRight,
  arrow_back: ArrowLeft,
  event_busy: CalendarX,
  corporate_fare: Building2,
  keyboard_arrow_down: ChevronDown,
  keyboard_arrow_up: ChevronUp,
  volunteer_activism: Heart,
  upload_file: Upload,
  picture_as_pdf: FileText,
  image: Image,
  folder_shared: FolderOpen,
  event: Calendar,
  pending_actions: Clock,
  check: Check,
  task_alt: CircleCheckBig,
  record_voice_over: Presentation,
  sports_soccer: Trophy,
  emoji_events: Trophy,
  dashboard: LayoutGrid,
  share: Share2,
  group: Users,
  groups: UsersRound,
  how_to_reg: UserCheck,
  calendar_month: Calendar,
  warning: AlertTriangle,
  notification_important: BellRing,
  auto_awesome: Sparkles,
  celebration: PartyPopper,
  loader: LoaderCircle,
  rocket_launch: Rocket,
  sports_esports: Gamepad2,
  music_note: Music,
  diversity_3: Users,
};

export function Icon({ name, className, style, ...props }: IconProps) {
  const LucideIcon = iconMap[name];

  if (!LucideIcon) {
    return (
      <span
        aria-hidden="true"
        className={cn("inline-block select-none font-semibold", className)}
        style={style}
        {...props}
      >
        {name}
      </span>
    );
  }

  // Check if style indicates it's the filled bookmark
  const isFilledBookmark =
    name === "bookmark" &&
    style &&
    typeof style === "object" &&
    (("fontVariationSettings" in style &&
      String(style.fontVariationSettings).includes("'FILL' 1")) ||
      "fill" in style);

  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex items-center justify-center shrink-0", className)}
      style={style}
      {...props}
    >
      <LucideIcon
        className="w-[1em] h-[1em]"
        fill={isFilledBookmark ? "currentColor" : "none"}
      />
    </span>
  );
}
