import { Shield, Crown, Star, Code, FlaskConical, Sparkles } from 'lucide-react';
import { UserRole } from '@/hooks/useSecurePermissions';
import { ItemBadgeType } from '../types';

export interface BadgeConfig {
  icon: React.ElementType;
  label: string;
  className: string;
  iconClassName: string;
}

/**
 * Determines badge configuration based on menu roles
 * Priority: super_user > org_admin > other roles
 */
export function getMenuBadgeConfig(roles?: UserRole[]): BadgeConfig | null {
  if (!roles || roles.length === 0) return null;

  // Super User badge (highest priority for restricted features)
  if (roles.includes('super_user')) {
    return {
      icon: Shield,
      label: 'Super User',
      className: 'bg-united-blue/10 text-united-blue border-united-blue/20',
      iconClassName: 'w-3 h-3'
    };
  }

  // Organization Admin badge
  if (roles.includes('org_admin')) {
    return {
      icon: Crown,
      label: 'Admin',
      className: 'bg-destructive/10 text-destructive border-destructive/20',
      iconClassName: 'w-3 h-3'
    };
  }

  // Premium/Other roles badge
  return {
    icon: Star,
    label: 'Premium',
    className: 'bg-accent/10 text-accent-foreground border-accent/20',
    iconClassName: 'w-3 h-3'
  };
}

/**
 * Determines badge configuration based on item badge type
 */
export function getItemBadgeConfig(badge?: ItemBadgeType): BadgeConfig | null {
  if (!badge) return null;

  switch (badge) {
    case 'dev':
      return {
        icon: Code,
        label: 'Dev',
        className: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-700',
        iconClassName: 'w-3 h-3'
      };
    case 'research':
      return {
        icon: FlaskConical,
        label: 'Research',
        className: 'bg-united-navy/10 text-united-navy border-united-navy/30 dark:bg-united-navy/30 dark:text-united-gold-light dark:border-united-navy-lighter',
        iconClassName: 'w-3 h-3'
      };
    case 'beta':
      return {
        icon: Sparkles,
        label: 'Beta',
        className: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-700',
        iconClassName: 'w-3 h-3'
      };
    case 'new':
      return {
        icon: Sparkles,
        label: 'New',
        className: 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700',
        iconClassName: 'w-3 h-3'
      };
    default:
      return null;
  }
}
