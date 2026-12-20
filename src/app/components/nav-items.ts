import { IconName } from './icon/icon.component';

export interface NavItem {
  path: string;
  label: string;
  icon: IconName;
  badge: 'plan' | 'list' | null;
}

export const NAV_ITEMS: NavItem[] = [
  { path: '/recipes', label: 'Recipes', icon: 'utensils', badge: null },
  { path: '/plan', label: 'Plan', icon: 'calendar', badge: 'plan' },
  { path: '/list', label: 'Shopping', icon: 'cart', badge: 'list' },
];
