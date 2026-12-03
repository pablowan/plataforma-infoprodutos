import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Crown,
  FileText,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Package,
  Plus,
  Text,
  Trash2,
  TrendingUp,
  Upload,
  Video,
  X,
  type LucideProps,
} from "lucide-react";

type IconProps = LucideProps;

export const HomeIcon = (p: IconProps) => <LayoutDashboard size={18} strokeWidth={1.9} {...p} />;
export const BoxIcon = (p: IconProps) => <Package size={18} strokeWidth={1.9} {...p} />;
export const ChartIcon = (p: IconProps) => <TrendingUp size={18} strokeWidth={1.9} {...p} />;
export const LinkIcon = (p: IconProps) => <Link2 size={18} strokeWidth={1.9} {...p} />;
export const CrownIcon = (p: IconProps) => <Crown size={18} strokeWidth={1.9} {...p} />;
export const LogoutIcon = (p: IconProps) => <LogOut size={18} strokeWidth={1.9} {...p} />;
export const MenuIcon = (p: IconProps) => <Menu size={20} strokeWidth={1.9} {...p} />;
export const CloseIcon = (p: IconProps) => <X size={18} strokeWidth={1.9} {...p} />;
export const PlusIcon = (p: IconProps) => <Plus size={18} strokeWidth={2.1} {...p} />;
export const CopyIcon = (p: IconProps) => <Copy size={15} strokeWidth={1.9} {...p} />;
export const CheckIcon = (p: IconProps) => <Check size={16} strokeWidth={2.2} {...p} />;
export const AlertIcon = (p: IconProps) => <AlertTriangle size={18} strokeWidth={1.9} {...p} />;
export const FileIcon = (p: IconProps) => <FileText size={16} strokeWidth={1.9} {...p} />;
export const VideoIcon = (p: IconProps) => <Video size={16} strokeWidth={1.9} {...p} />;
export const TextIcon = (p: IconProps) => <Text size={16} strokeWidth={1.9} {...p} />;
export const ArrowUpIcon = (p: IconProps) => <ArrowUp size={16} strokeWidth={2} {...p} />;
export const ArrowDownIcon = (p: IconProps) => <ArrowDown size={16} strokeWidth={2} {...p} />;
export const TrashIcon = (p: IconProps) => <Trash2 size={16} strokeWidth={1.9} {...p} />;
export const UploadIcon = (p: IconProps) => <Upload size={16} strokeWidth={1.9} {...p} />;
export const ArrowLeftIcon = (p: IconProps) => <ArrowLeft size={16} strokeWidth={2} {...p} />;
