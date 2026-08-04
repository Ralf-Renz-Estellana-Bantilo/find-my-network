import type { Config } from 'tailwindcss'
import { fontFamily } from 'tailwindcss/defaultTheme'

const config: Config = {
    darkMode: ['class'],
    content: [
        './pages/**/*.{ts,tsx}',
        './components/**/*.{ts,tsx}',
        './app/**/*.{ts,tsx}',
        './features/**/*.{ts,tsx}',
        './src/**/*.{ts,tsx}',
    ],
    prefix: '',
    theme: {
        container: {
            center: true,
            padding: '1.25rem',
            screens: { '2xl': '1400px' },
        },
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#3ecf8e',
                    foreground: '#171717',
                    container: '#4ade80',
                    'container-foreground': '#171717',
                    deep: '#24b47e',
                    soft: '#4ade80',
                },
                secondary: {
                    DEFAULT: 'hsl(var(--secondary))',
                    foreground: 'hsl(var(--secondary-foreground))',
                    container: 'hsl(var(--surface-container-high))',
                    'container-foreground': 'hsl(var(--on-surface))',
                },
                tertiary: {
                    DEFAULT: '#ff2201',
                    foreground: '#ffffff',
                    container: '#ffe5e0',
                    'container-foreground': '#171717',
                },
                surface: {
                    DEFAULT: 'hsl(var(--surface))',
                    dim: 'hsl(var(--surface-dim))',
                    bright: 'hsl(var(--surface-bright))',
                    container: {
                        lowest: 'hsl(var(--surface-container-lowest))',
                        low: 'hsl(var(--surface-container-low))',
                        DEFAULT: 'hsl(var(--surface-container))',
                        high: 'hsl(var(--surface-container-high))',
                        highest: 'hsl(var(--surface-container-highest))',
                    },
                    tint: '#3ecf8e',
                    variant: 'hsl(var(--surface-variant))',
                    night: {
                        DEFAULT: '#1c1c1c',
                        soft: '#202020',
                    },
                },
                'on-surface': {
                    DEFAULT: 'hsl(var(--on-surface))',
                    variant: 'hsl(var(--on-surface-variant))',
                },
                outline: {
                    DEFAULT: 'hsl(var(--outline))',
                    variant: 'hsl(var(--outline-variant))',
                },
                ink: {
                    DEFAULT: 'hsl(var(--ink))',
                    secondary: 'hsl(var(--ink-secondary))',
                    mute: 'hsl(var(--ink-mute))',
                    'mute-2': 'hsl(var(--ink-mute-2))',
                    faint: 'hsl(var(--ink-faint))',
                },
                hairline: {
                    DEFAULT: 'hsl(var(--hairline))',
                    strong: 'hsl(var(--hairline-strong))',
                    cool: 'hsl(var(--hairline-cool))',
                    'cool-2': 'hsl(var(--hairline-cool-2))',
                    'cool-3': 'hsl(var(--hairline-cool-3))',
                },
                canvas: {
                    DEFAULT: 'hsl(var(--canvas))',
                    soft: 'hsl(var(--canvas-soft))',
                    night: 'hsl(var(--surface-container-lowest))',
                    'night-soft': 'hsl(var(--surface-container-low))',
                },
                border: 'hsl(var(--border))',
                input: 'hsl(var(--input))',
                ring: 'hsl(var(--ring))',
                background: 'hsl(var(--background))',
                foreground: 'hsl(var(--foreground))',
                destructive: {
                    DEFAULT: 'hsl(var(--destructive))',
                    foreground: 'hsl(var(--destructive-foreground))',
                },
                muted: {
                    DEFAULT: 'hsl(var(--muted))',
                    foreground: 'hsl(var(--muted-foreground))',
                },
                accent: {
                    DEFAULT: 'hsl(var(--accent))',
                    foreground: 'hsl(var(--accent-foreground))',
                },
                popover: {
                    DEFAULT: 'hsl(var(--popover))',
                    foreground: 'hsl(var(--popover-foreground))',
                },
                card: {
                    DEFAULT: 'hsl(var(--card))',
                    foreground: 'hsl(var(--card-foreground))',
                },
            },
            borderRadius: {
                xs: '4px',
                sm: '6px',
                DEFAULT: '8px',
                md: '8px',
                lg: '12px',
                xl: '16px',
                full: '9999px',
            },
            fontFamily: {
                sans: [
                    'var(--font-source-sans)',
                    '"Source Sans 3"',
                    '"Source Sans Pro"',
                    ...fontFamily.sans,
                ],
                mono: ['ui-monospace', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
            },
            fontSize: {
                // Supabaze typography tier
                'display-xxl': [
                    '64px',
                    { lineHeight: '1.1', letterSpacing: '-1.92px', fontWeight: '500' },
                ],
                'display-xl': [
                    '48px',
                    { lineHeight: '1.1', letterSpacing: '-1.44px', fontWeight: '500' },
                ],
                'display-lg': [
                    '36px',
                    { lineHeight: '1.15', letterSpacing: '-0.72px', fontWeight: '500' },
                ],
                'display-md': [
                    '28px',
                    { lineHeight: '1.2', letterSpacing: '-0.42px', fontWeight: '500' },
                ],
                'heading-lg': ['22px', { lineHeight: '1.2', fontWeight: '500' }],
                'heading-md': ['18px', { lineHeight: '1.4', fontWeight: '500' }],
                'body-lg': ['18px', { lineHeight: '1.55', fontWeight: '400' }],
                'body-md': ['16px', { lineHeight: '1.5', fontWeight: '400' }],
                'button-md': ['14px', { lineHeight: '1', fontWeight: '500' }],
                caption: ['13px', { lineHeight: '1.45', fontWeight: '400' }],
                micro: ['12px', { lineHeight: '1.45', fontWeight: '400' }],
                code: ['14px', { lineHeight: '1.5', fontWeight: '400' }],
                // Legacy aliases retained for existing pages
                'headline-lg': [
                    '48px',
                    { lineHeight: '1.1', letterSpacing: '-1.44px', fontWeight: '500' },
                ],
                'headline-md': [
                    '36px',
                    { lineHeight: '1.15', letterSpacing: '-0.72px', fontWeight: '500' },
                ],
                'headline-sm': [
                    '28px',
                    { lineHeight: '1.2', letterSpacing: '-0.42px', fontWeight: '500' },
                ],
                'title-lg': ['18px', { lineHeight: '1.4', fontWeight: '500' }],
                'title-md': ['16px', { lineHeight: '1.5', fontWeight: '500' }],
                'label-lg': ['13px', { lineHeight: '1.45', fontWeight: '500' }],
                'label-md': ['12px', { lineHeight: '1.45', fontWeight: '500' }],
            },
            spacing: {
                gutter: '1rem',
                'margin-mobile': '1.25rem',
                'margin-desktop': '2rem',
            },
            boxShadow: {
                'level-1': '0 1px 3px rgba(0,0,0,0.08)',
                'level-2': '0 4px 8px rgba(0,0,0,0.08)',
                'level-3': '0 8px 12px rgba(0,0,0,0.12)',
                fab: '0 6px 16px rgba(62,207,142,0.35)',
                marker: '0 2px 8px rgba(0,0,0,0.20)',
                glass: '0 4px 16px rgba(0,0,0,0.08)',
            },
            backdropBlur: {
                glass: '12px',
            },
            keyframes: {
                'accordion-down': {
                    from: { height: '0' },
                    to: { height: 'var(--radix-accordion-content-height)' },
                },
                'accordion-up': {
                    from: { height: 'var(--radix-accordion-content-height)' },
                    to: { height: '0' },
                },
                'fade-in': {
                    from: { opacity: '0', transform: 'translateY(8px)' },
                    to: { opacity: '1', transform: 'translateY(0)' },
                },
                'slide-up': {
                    from: { transform: 'translateY(100%)' },
                    to: { transform: 'translateY(0)' },
                },
                'pulse-ring': {
                    '0%, 100%': { opacity: '1', transform: 'scale(1)' },
                    '50%': { opacity: '0', transform: 'scale(1.6)' },
                },
                'location-bounce': {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-4px)' },
                },
                shimmer: {
                    '0%': { backgroundPosition: '-200% 0' },
                    '100%': { backgroundPosition: '200% 0' },
                },
            },
            animation: {
                'accordion-down': 'accordion-down 0.2s ease-out',
                'accordion-up': 'accordion-up 0.2s ease-out',
                'fade-in': 'fade-in 0.3s ease-out',
                'slide-up': 'slide-up 0.4s cubic-bezier(0.32, 0.72, 0, 1)',
                'pulse-ring': 'pulse-ring 2s ease-in-out infinite',
                'location-bounce': 'location-bounce 1s ease-in-out infinite',
                shimmer: 'shimmer 2s linear infinite',
            },
        },
    },
    plugins: [require('tailwindcss-animate')],
}

export default config
