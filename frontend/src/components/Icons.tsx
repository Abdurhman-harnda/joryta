"use client";
import {
  ShoppingBag, User, Truck, Check, ArrowLeft, Printer, UploadSimple, ShieldCheck, Lightning, Eye,
  Trash, Plus, Minus, Play, Sparkle, Package, Palette, BookOpen, Star, Heart, MagnifyingGlass, X,
  WhatsappLogo, House, SquaresFour, ArrowUp, Cube, GraduationCap, Gift, Clock, CalendarBlank, Phone, NotePencil,
  ShareNetwork, Copy, ChatCircleDots, Info, Warning, FileText, MapPin, Tag, Backpack, Notebook, Confetti, Flag, Hourglass, Prohibit, Flame, PenNib, Leaf, type Icon as PhIcon,
} from "@phosphor-icons/react";

const MAP = {
  cart: ShoppingBag, user: User, truck: Truck, check: Check, arrow: ArrowLeft, printer: Printer,
  upload: UploadSimple, shield: ShieldCheck, bolt: Lightning, eye: Eye, trash: Trash, plus: Plus,
  minus: Minus, play: Play, sparkle: Sparkle, package: Package, palette: Palette, book: BookOpen, star: Star,
  heart: Heart, search: MagnifyingGlass, x: X, whatsapp: WhatsappLogo, house: House, grid: SquaresFour, up: ArrowUp,
  cube: Cube, grad: GraduationCap, gift: Gift, clock: Clock, calendar: CalendarBlank, phone: Phone, note: NotePencil,
  share: ShareNetwork, copy: Copy, chat: ChatCircleDots, info: Info, warning: Warning, file: FileText, pin: MapPin,
  tag: Tag, bag: Backpack, notebook: Notebook, party: Confetti, flag: Flag, wait: Hourglass, no: Prohibit, flame: Flame, pen: PenNib, leaf: Leaf,
} satisfies Record<string, PhIcon>;
const BOLD = new Set(["check", "plus", "minus", "arrow", "x", "up"]);

export type IconName = keyof typeof MAP;
export default function Icon({ name, className = "h-5 w-5", weight }: { name: IconName; className?: string; weight?: "duotone" | "bold" | "fill" | "regular" }) {
  const C = MAP[name];
  return <C weight={weight ?? (BOLD.has(name) ? "bold" : "duotone")} className={name === "arrow" ? `${className} icon-arrow` : className} aria-hidden />;
}
