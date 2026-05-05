/**
 * Forecura Design System - Color Tokens
 * All colors defined as HSL values for CSS variable compatibility
 */

export const colors = {
  // Brand Colors
  primary: {
    DEFAULT: '262 83% 58%',      // Forecura Purple
    foreground: '210 40% 98%',
  },
  
  // Semantic Colors
  success: {
    DEFAULT: '142 76% 36%',
    foreground: '210 40% 98%',
    muted: '142 50% 45%',        // Calmer success for healthcare
  },
  
  warning: {
    DEFAULT: '38 92% 50%',
    foreground: '210 40% 98%',
    muted: '38 70% 55%',         // Amber attention
  },
  
  danger: {
    DEFAULT: '0 84% 60%',
    foreground: '210 40% 98%',
    muted: '0 60% 55%',          // Muted red for healthcare (not alarming)
  },
  
  info: {
    DEFAULT: '199 89% 48%',
    foreground: '210 40% 98%',
  },
  
  // AI/Digital Twin Accent (Indigo)
  ai: {
    DEFAULT: '240 65% 50%',      // Deep indigo
    foreground: '210 40% 98%',
    muted: '240 50% 60%',
    light: '240 80% 95%',        // Background tint
    glow: '240 80% 70%',         // Glow effects
  },
  
  // Forecura Brand Palette
  forecura: {
    purple: {
      50: '249 85% 97%',
      100: '249 85% 97%',
      200: '250 100% 93%',
      300: '252 91% 85%',
      400: '255 87% 76%',
      500: '262 83% 68%',
      600: '262 52% 56%',
      700: '263 69% 50%',
      800: '220 39% 21%',
      900: '220 50% 12%',
    },
    blue: {
      50: '214 100% 97%',
      100: '214 87% 91%',
      400: '199 89% 48%',
      600: '200 98% 39%',
    },
    indigo: {
      50: '240 80% 97%',
      100: '240 80% 95%',
      200: '240 70% 90%',
      500: '240 65% 50%',
      600: '240 60% 45%',
      700: '240 55% 40%',
    },
    // Clinical-modern palette (navy + teal) for Forecura AI
    navy: {
      50: '222 47% 97%',
      100: '220 33% 93%',
      200: '222 30% 80%',
      300: '222 35% 65%',
      400: '222 40% 50%',
      500: '222 47% 25%',    // Primary navy
      600: '222 47% 20%',
      700: '222 47% 15%',
      800: '222 47% 12%',
      900: '222 47% 8%',
    },
    teal: {
      50: '174 62% 97%',
      100: '174 62% 90%',
      200: '174 55% 75%',
      300: '174 50% 60%',
      400: '174 62% 45%',    // Primary teal accent
      500: '174 62% 38%',
      600: '174 62% 32%',
      700: '174 62% 25%',
    },
    offWhite: '220 14% 96%',   // Light background
    softGrey: '220 13% 91%',   // Card backgrounds
  },
  
  // Status Colors (Healthcare-optimized)
  status: {
    normal: '142 76% 36%',       // Green - stable
    attention: '38 92% 50%',     // Amber - needs attention
    critical: '0 60% 55%',       // Muted red - serious but calm
    pending: '220 13% 60%',      // Gray - processing
    info: '199 89% 48%',         // Blue - informational
  },

  // Risk level colors (muted for clinical use)
  risk: {
    low: '142 50% 45%',
    moderate: '38 70% 50%',
    high: '0 60% 55%',
    critical: '0 70% 45%',
  },
} as const;

// Light theme semantic mappings
export const lightTheme = {
  background: '0 0% 100%',
  foreground: '222.2 84% 4.9%',
  card: '0 0% 100%',
  'card-foreground': '222.2 84% 4.9%',
  popover: '0 0% 100%',
  'popover-foreground': '222.2 84% 4.9%',
  primary: '262 83% 58%',
  'primary-foreground': '210 40% 98%',
  secondary: '220 13% 91%',
  'secondary-foreground': '222.2 84% 4.9%',
  muted: '220 13% 91%',
  'muted-foreground': '215.4 16.3% 46.9%',
  accent: '262 83% 58%',
  'accent-foreground': '210 40% 98%',
  destructive: '0 60% 55%',
  'destructive-foreground': '210 40% 98%',
  border: '220 13% 91%',
  input: '220 13% 91%',
  ring: '262 83% 58%',
  // Extended tokens
  success: '142 76% 36%',
  'success-foreground': '210 40% 98%',
  warning: '38 92% 50%',
  'warning-foreground': '210 40% 98%',
  info: '199 89% 48%',
  'info-foreground': '210 40% 98%',
  ai: '240 65% 50%',
  'ai-foreground': '210 40% 98%',
  'ai-muted': '240 80% 95%',
} as const;

// Dark theme semantic mappings
export const darkTheme = {
  background: '222.2 84% 4.9%',
  foreground: '210 40% 98%',
  card: '222.2 60% 8%',
  'card-foreground': '210 40% 98%',
  popover: '222.2 60% 8%',
  'popover-foreground': '210 40% 98%',
  primary: '262 83% 68%',
  'primary-foreground': '222.2 47.4% 11.2%',
  secondary: '217.2 32.6% 17.5%',
  'secondary-foreground': '210 40% 98%',
  muted: '217.2 32.6% 17.5%',
  'muted-foreground': '215 20.2% 65.1%',
  accent: '262 60% 50%',
  'accent-foreground': '210 40% 98%',
  destructive: '0 50% 40%',
  'destructive-foreground': '210 40% 98%',
  border: '217.2 32.6% 17.5%',
  input: '217.2 32.6% 17.5%',
  ring: '262 60% 60%',
  // Extended tokens
  success: '142 60% 40%',
  'success-foreground': '210 40% 98%',
  warning: '38 80% 50%',
  'warning-foreground': '210 40% 98%',
  info: '199 70% 50%',
  'info-foreground': '210 40% 98%',
  ai: '240 60% 60%',
  'ai-foreground': '210 40% 98%',
  'ai-muted': '240 30% 20%',
} as const;

export type ColorToken = keyof typeof colors;
export type ThemeColors = typeof lightTheme;
