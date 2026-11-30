/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        paper: 'var(--bg-paper)',
        'paper-card': 'var(--bg-card)',
        'paper-subtle': 'var(--bg-subtle)',
        'ink': 'var(--text-main)',
        'ink-muted': 'var(--text-muted)',
        'ink-border': 'var(--border-main)',
        'ink-border-subtle': 'var(--border-subtle)',
        accent: {
          DEFAULT: 'var(--accent)',
          hover: 'var(--accent-hover)',
          subtle: 'var(--accent-subtle)',
          ink: 'var(--accent-ink)',
        }
      },
      fontFamily: {
        serif: ['Georgia', 'serif'],
        mono: ['Consolas', 'ui-monospace', 'monospace'],
        sans: ['system-ui', 'sans-serif'],
      },
      boxShadow: {
        'brutal': '6px 6px 0px var(--shadow-color)',
        'brutal-sm': '3px 3px 0px var(--shadow-color)',
        'brutal-xs': '2px 2px 0px var(--shadow-color)',
        'paper-artifact': '0 20px 40px -15px rgba(0,0,0,0.12), 0 0 0 1px var(--border-subtle)',
      }
    },
  },
  plugins: [],
}
