/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#05060f',
        navy: {
          950: '#05060f',
          900: '#0b1020',
          800: '#111827',
          700: '#1e293b',
        },
        cyber: {
          cyan: '#22d3ee',
          violet: '#8b5cf6',
          green: '#34d399',
          amber: '#fbbf24',
          red: '#f43f5e',
          muted: '#64748b',
        },
      },
      fontFamily: {
        heading: ['Orbitron', 'sans-serif'],
        mono: ['Orbitron', 'monospace'],
        sans: ['Hind Siliguri', 'Inter', 'sans-serif'],
        bengali: ['Hind Siliguri', 'Noto Sans Bengali', 'sans-serif'],
      },
      boxShadow: {
        'neon-cyan': '0 0 20px -3px rgba(34, 211, 238, 0.45)',
        'neon-violet': '0 0 20px -3px rgba(139, 92, 246, 0.45)',
        'neon-green': '0 0 20px -3px rgba(52, 211, 153, 0.5)',
        'neon-amber': '0 0 20px -3px rgba(251, 191, 36, 0.5)',
        'neon-red': '0 0 25px -2px rgba(244, 63, 94, 0.6)',
      },
      animation: {
        'scanline': 'scanline 4s linear infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'flicker': 'flicker 0.15s ease infinite alternate',
      },
      keyframes: {
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(1000%)' },
        },
        flicker: {
          '0%': { opacity: '0.85' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
