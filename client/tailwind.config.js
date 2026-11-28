/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#F0F2F6',
        surface: '#FFFFFF',
        accentYellow: '#FCE34D',
        accentYellowHover: '#EBD238',
        accentNavy: '#181926',
        navyCard: '#1C1D2A',
        softBorder: '#E5E7EB',
        softGreen: '#E8F8EE',
        softYellow: '#FEF9E7',
        softBlue: '#EBF5FF',
        softRose: '#FEE8E8',
        // Military & Tactical Army Dark Palette
        military: {
          dark: '#080C09',       // Deepest stealth carbon black
          card: '#0D1610',       // Tactical carbon panel
          surface: '#122016',    // Elevated military surface
          border: '#1F3826',     // Tactical border green
          borderLight: '#2D4F36',// Highlighted border
          borderGlow: '#22C55E', // Glowing night-vision green
          green: '#22C55E',      // Radar phosphor green
          neon: '#00FF85',       // High-voltage tactical green
          phosphor: '#86EFAC',   // HUD text phosphor green
          olive: '#3B533E',      // Camo olive drab
          camo: '#1B2C1F',       // Dark camo foliage
          brass: '#EAB308',      // Military ordnance brass
          amber: '#F59E0B',      // Tactical alert amber
          red: '#EF4444',        // Hostile / Threat red
          cyan: '#06B6D4',       // Telemetry radar blue
        },
        charcoal: {
          900: '#111827',
          800: '#1F2937',
          700: '#334155',
          600: '#475569',
          500: '#64748B',
          400: '#94A3B8',
          300: '#CBD5E1',
          200: '#E2E8F0',
          100: '#F1F5F9',
          50: '#F8FAFC',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        orbitron: ['Orbitron', 'sans-serif'],
        mono: ['Share Tech Mono', 'Courier New', 'monospace'],
        kalam: ['Kalam', 'cursive'],
        caveat: ['Caveat', 'cursive'],
        handwriting: ['Caveat', 'Kalam', 'cursive'],
      },
      boxShadow: {
        'soft-sm': '0 2px 8px rgba(0, 0, 0, 0.04)',
        'soft-md': '0 8px 24px rgba(0, 0, 0, 0.05)',
        'soft-lg': '0 16px 36px rgba(0, 0, 0, 0.07)',
        'tactical-glow': '0 0 15px rgba(34, 197, 94, 0.25)',
        'tactical-neon': '0 0 25px rgba(0, 255, 133, 0.4)',
        'tactical-card': '0 4px 20px -2px rgba(0, 0, 0, 0.8), 0 0 12px rgba(34, 197, 94, 0.06)',
      },
      borderRadius: {
        '3xl': '24px',
        '4xl': '32px',
      }
    },
  },
  plugins: [],
}
