/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'rgb(var(--color-primary-rgb) / <alpha-value>)',
          hover: 'rgb(var(--color-primary-hover-rgb) / <alpha-value>)',
          light: 'var(--color-primary-light)',
          border: 'var(--color-primary-border)',
        },
        accent: {
          DEFAULT: 'rgb(var(--color-accent-rgb) / <alpha-value>)',
          hover: 'rgb(var(--color-accent-hover-rgb) / <alpha-value>)',
          light: 'var(--color-accent-light)',
        },
        success: {
          DEFAULT: 'rgb(var(--color-success-rgb) / <alpha-value>)',
          hover: 'rgb(var(--color-success-hover-rgb) / <alpha-value>)',
          light: 'var(--color-success-light)',
        },
        background: {
          DEFAULT: 'rgb(var(--color-background-rgb) / <alpha-value>)',
          soft: 'rgb(var(--color-background-soft-rgb) / <alpha-value>)',
        },
        surface: {
          DEFAULT: 'rgb(var(--color-surface-rgb) / <alpha-value>)',
          raised: 'rgb(var(--color-surface-raised-rgb) / <alpha-value>)',
          0: 'rgb(var(--color-surface-0-rgb) / <alpha-value>)',
          1: 'rgb(var(--color-surface-1-rgb) / <alpha-value>)',
          2: 'rgb(var(--color-surface-2-rgb) / <alpha-value>)',
          hover: 'rgb(var(--color-surface-hover-rgb) / <alpha-value>)',
        },
        text: {
          DEFAULT: 'rgb(var(--color-text-rgb) / <alpha-value>)',
          primary: 'rgb(var(--color-text-primary-rgb) / <alpha-value>)',
          secondary: 'rgb(var(--color-text-secondary-rgb) / <alpha-value>)',
          tertiary: 'rgb(var(--color-text-tertiary-rgb) / <alpha-value>)',
          muted: 'rgb(var(--color-text-muted-rgb) / <alpha-value>)',
          light: 'rgb(var(--color-text-light-rgb) / <alpha-value>)',
        },
        warning: {
          DEFAULT: 'rgb(var(--color-warning-rgb) / <alpha-value>)',
          light: 'var(--color-warning-light)',
        },
        danger: {
          DEFAULT: 'rgb(var(--color-danger-rgb) / <alpha-value>)',
          light: 'var(--color-danger-light)',
        },
        info: {
          DEFAULT: 'rgb(var(--color-info-rgb) / <alpha-value>)',
          light: 'var(--color-info-light)',
        },
        border: {
          DEFAULT: 'rgb(var(--color-border-rgb) / <alpha-value>)',
          hover: 'rgb(var(--color-border-hover-rgb) / <alpha-value>)',
        },
        // Metric card backgrounds (brief spec)
        'elo-bg':     'var(--color-elo-bg)',
        'topics-bg':  'var(--color-topics-bg)',
        'streak-bg':  'var(--color-streak-bg)',
        'courses-bg': 'var(--color-courses-bg)',
      },
      spacing: {
        '1': '4px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '6': '24px',
        '8': '32px',
        'xs':  'var(--spacing-xs)',
        'sm':  'var(--spacing-sm)',
        'md':  'var(--spacing-md)',
        'lg':  'var(--spacing-lg)',
        'xl':  'var(--spacing-xl)',
        '2xl': 'var(--spacing-2xl)',
        '3xl': 'var(--spacing-3xl)',
        '4xl': 'var(--spacing-4xl)',
      },
      borderRadius: {
        'sm': 'var(--radius-sm)',
        'md': 'var(--radius-md)',
        'lg': 'var(--radius-lg)',
        'xl': 'var(--radius-xl)',
      },
      boxShadow: {
        // 4-level elevation system
        '1':     'var(--shadow-1)',
        '2':     'var(--shadow-2)',
        '3':     'var(--shadow-3)',
        '4':     'var(--shadow-4)',
        // Legacy aliases
        'sm':    'var(--shadow-1)',
        'md':    'var(--shadow-2)',
        'lg':    'var(--shadow-3)',
        'float': 'var(--shadow-4)',
        // Brand-color shadows
        'blue':  'var(--shadow-blue)',
        'green': 'var(--shadow-green)',
        'gold':  'var(--shadow-gold)',
        'glow':  'var(--shadow-glow)',
      },
      fontFamily: {
        sans:   ['"DM Sans"', 'Inter', 'Segoe UI', '-apple-system', 'sans-serif'],
        heading: ['"Bricolage Grotesque"', 'sans-serif'],
        body:   ['"DM Sans"', 'sans-serif'],
        outfit: ['Outfit', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
