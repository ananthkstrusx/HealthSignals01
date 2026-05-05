
import type { Config } from "tailwindcss";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: {
				DEFAULT: '1rem',
				sm: '1.5rem',
				md: '2rem',
				lg: '2.5rem',
				xl: '3rem',
				'2xl': '4rem'
			},
			screens: {
				'sm': '640px',
				'md': '768px',
				'lg': '1024px',
				'xl': '1280px',
				'2xl': '1400px'
			}
		},
		screens: {
			'xs': '375px',
			'sm': '640px',
			'md': '768px',
			'lg': '1024px',
			'xl': '1280px',
			'2xl': '1536px',
			// Touch-specific breakpoints
			'touch': {'raw': '(hover: none) and (pointer: coarse)'},
			'no-touch': {'raw': '(hover: hover) and (pointer: fine)'},
			// Orientation-specific
			'portrait': {'raw': '(orientation: portrait)'},
			'landscape': {'raw': '(orientation: landscape)'},
			// Device-specific
			'mobile': {'max': '767px'},
			'tablet': {'min': '768px', 'max': '1023px'},
			'desktop': {'min': '1024px'},
		},
	extend: {
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
				},
				// Status colors
				success: {
					DEFAULT: 'hsl(var(--success))',
					foreground: 'hsl(var(--success-foreground))'
				},
				warning: {
					DEFAULT: 'hsl(var(--warning))',
					foreground: 'hsl(var(--warning-foreground))'
				},
				info: {
					DEFAULT: 'hsl(var(--info))',
					foreground: 'hsl(var(--info-foreground))'
				},
				// AI/Digital Twin accent
				ai: {
					DEFAULT: 'hsl(var(--ai))',
					foreground: 'hsl(var(--ai-foreground))',
					muted: 'hsl(var(--ai-muted))',
					glow: 'hsl(var(--ai-glow))'
				},
				// Forecura brand palette
				forecura: {
					purple: {
						50: 'hsl(249 85% 97%)',
						100: 'hsl(249 85% 97%)',
						200: 'hsl(250 100% 93%)',
						300: 'hsl(252 91% 85%)',
						400: 'hsl(255 87% 76%)',
						500: 'hsl(262 83% 68%)',
						600: 'hsl(262 52% 56%)',
						700: 'hsl(263 69% 50%)',
						800: 'hsl(220 39% 21%)',
						900: 'hsl(220 50% 12%)',
					},
					blue: {
						50: 'hsl(214 100% 97%)',
						100: 'hsl(214 87% 91%)',
						400: 'hsl(199 89% 48%)',
						600: 'hsl(200 98% 39%)',
					},
					indigo: {
						50: 'hsl(240 80% 97%)',
						100: 'hsl(240 80% 95%)',
						200: 'hsl(240 70% 90%)',
						500: 'hsl(240 65% 50%)',
						600: 'hsl(240 60% 45%)',
						700: 'hsl(240 55% 40%)',
					},
				},
				// United Airlines Color Palette
				united: {
					navy: {
						DEFAULT: 'hsl(var(--united-navy))',
						dark: 'hsl(var(--united-navy-dark))',
						light: 'hsl(var(--united-navy-light))',
						lighter: 'hsl(var(--united-navy-lighter))',
					},
					blue: {
						DEFAULT: 'hsl(var(--united-blue))',
						light: 'hsl(var(--united-blue-light))',
						muted: 'hsl(var(--united-blue-muted))',
					},
					gold: {
						DEFAULT: 'hsl(var(--united-gold))',
						light: 'hsl(var(--united-gold-light))',
						muted: 'hsl(var(--united-gold-muted))',
					},
				},
				// Forecura AI Clinical-Modern Palette (Navy + Teal)
				'forecura-navy': {
					50: 'hsl(var(--forecura-navy-50))',
					100: 'hsl(var(--forecura-navy-100))',
					200: 'hsl(var(--forecura-navy-200))',
					300: 'hsl(var(--forecura-navy-300))',
					400: 'hsl(var(--forecura-navy-400))',
					500: 'hsl(var(--forecura-navy-500))',
					600: 'hsl(var(--forecura-navy-600))',
					700: 'hsl(var(--forecura-navy-700))',
					800: 'hsl(var(--forecura-navy-800))',
					900: 'hsl(var(--forecura-navy-900))',
				},
				'forecura-teal': {
					50: 'hsl(var(--forecura-teal-50))',
					100: 'hsl(var(--forecura-teal-100))',
					200: 'hsl(var(--forecura-teal-200))',
					300: 'hsl(var(--forecura-teal-300))',
					400: 'hsl(var(--forecura-teal-400))',
					500: 'hsl(var(--forecura-teal-500))',
					600: 'hsl(var(--forecura-teal-600))',
					700: 'hsl(var(--forecura-teal-700))',
				},
				'forecura-offwhite': 'hsl(var(--forecura-offwhite))',
				'forecura-softgrey': 'hsl(var(--forecura-softgrey))',
				// Risk colors (clinical - muted)
				risk: {
					low: 'hsl(var(--risk-low))',
					moderate: 'hsl(var(--risk-moderate))',
					high: 'hsl(var(--risk-high))',
					critical: 'hsl(var(--risk-critical))',
				},
			},
			spacing: {
				'touch': '44px', // Minimum touch target size
				'safe-top': 'env(safe-area-inset-top)',
				'safe-bottom': 'env(safe-area-inset-bottom)',
				'safe-left': 'env(safe-area-inset-left)',
				'safe-right': 'env(safe-area-inset-right)',
			},
			fontSize: {
				// Responsive text sizing
				'xs': ['0.75rem', { lineHeight: '1rem' }],
				'sm': ['0.875rem', { lineHeight: '1.25rem' }],
				'base': ['1rem', { lineHeight: '1.5rem' }],
				'lg': ['1.125rem', { lineHeight: '1.75rem' }],
				'xl': ['1.25rem', { lineHeight: '1.75rem' }],
				'2xl': ['1.5rem', { lineHeight: '2rem' }],
				'3xl': ['1.875rem', { lineHeight: '2.25rem' }],
				'4xl': ['2.25rem', { lineHeight: '2.5rem' }],
				// Mobile-optimized sizes
				'mobile-xs': ['0.8125rem', { lineHeight: '1.125rem' }],
				'mobile-sm': ['0.9375rem', { lineHeight: '1.375rem' }],
				'mobile-base': ['1.0625rem', { lineHeight: '1.625rem' }],
				'mobile-lg': ['1.1875rem', { lineHeight: '1.875rem' }],
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				'accordion-down': {
					from: { height: '0' },
					to: { height: 'var(--radix-accordion-content-height)' }
				},
				'accordion-up': {
					from: { height: 'var(--radix-accordion-content-height)' },
					to: { height: '0' }
				},
				'fade-in': {
					from: { opacity: '0' },
					to: { opacity: '1' }
				},
				'fade-out': {
					from: { opacity: '1' },
					to: { opacity: '0' }
				},
				'slide-up': {
					from: { opacity: '0', transform: 'translateY(10px)' },
					to: { opacity: '1', transform: 'translateY(0)' }
				},
				'slide-down': {
					from: { opacity: '0', transform: 'translateY(-10px)' },
					to: { opacity: '1', transform: 'translateY(0)' }
				},
				'slide-in-right': {
					from: { opacity: '0', transform: 'translateX(10px)' },
					to: { opacity: '1', transform: 'translateX(0)' }
				},
				'slide-in-left': {
					from: { opacity: '0', transform: 'translateX(-10px)' },
					to: { opacity: '1', transform: 'translateX(0)' }
				},
				'pulse-gentle': {
					'0%, 100%': { opacity: '1' },
					'50%': { opacity: '0.7' }
				},
			'scale-in': {
					from: { opacity: '0', transform: 'scale(0.95)' },
					to: { opacity: '1', transform: 'scale(1)' }
				},
				'ticker': {
					'0%': { transform: 'translateX(0)' },
					'100%': { transform: 'translateX(-50%)' }
				}
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
				'fade-in': 'fade-in 0.2s ease-out',
				'fade-out': 'fade-out 0.2s ease-out',
				'slide-up': 'slide-up 0.3s ease-out',
				'slide-down': 'slide-down 0.3s ease-out',
				'slide-in-right': 'slide-in-right 0.3s ease-out',
				'slide-in-left': 'slide-in-left 0.3s ease-out',
				'pulse-gentle': 'pulse-gentle 2s ease-in-out infinite',
			'scale-in': 'scale-in 0.2s ease-out',
				'ticker': 'ticker 10s linear infinite'
			},
			// Transition utilities
			transitionProperty: {
				'colors': 'color, background-color, border-color, text-decoration-color, fill, stroke',
				'shadow': 'box-shadow',
			},
			boxShadow: {
				'hover': '0 4px 12px -2px rgb(0 0 0 / 0.12), 0 2px 6px -2px rgb(0 0 0 / 0.08)',
				'ai-glow': '0 0 20px -5px hsl(240 65% 50% / 0.3)',
				'ai-glow-lg': '0 0 40px -10px hsl(240 65% 50% / 0.4)',
				'success-glow': '0 0 12px -3px hsl(142 76% 36% / 0.4)',
				'warning-glow': '0 0 12px -3px hsl(38 92% 50% / 0.4)',
				'danger-glow': '0 0 12px -3px hsl(0 60% 55% / 0.3)',
			}
		}
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config;
