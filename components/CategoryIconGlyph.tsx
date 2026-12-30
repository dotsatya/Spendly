import React from 'react';
import {
  BookOpen,
  Briefcase,
  Building2,
  Car,
  Film,
  Gift,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  LayoutGrid,
  Lightbulb,
  type LucideIcon,
  Plane,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  TrendingUp,
  Utensils,
  Wallet,
} from 'lucide-react-native';
import { CategoryKey } from '@/constants/categories';

const CATEGORY_ICON_MAP: Record<CategoryKey, LucideIcon> = {
  food: Utensils,
  groceries: ShoppingCart,
  transport: Car,
  shopping: ShoppingBag,
  entertainment: Film,
  health: HeartPulse,
  utilities: Lightbulb,
  rent: Home,
  education: BookOpen,
  travel: Plane,
  insurance: Shield,
  subscriptions: Smartphone,
  emi: Landmark,
  personal_care: Sparkles,
  other: LayoutGrid,
  salary: Briefcase,
  freelance: Laptop,
  business: Building2,
  investment: TrendingUp,
  gift: Gift,
  other_income: Wallet,
};

/** Renders the monochrome vector icon for a category. */
export function CategoryIconGlyph({
  category,
  size = 18,
  color,
  strokeWidth = 1.9,
}: {
  category: CategoryKey;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const IconComponent = CATEGORY_ICON_MAP[category] ?? LayoutGrid;
  return React.createElement(IconComponent, { size, color, strokeWidth });
}
