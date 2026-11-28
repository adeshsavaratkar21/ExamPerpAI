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
        // Indian Army & Tactical Military Game Palette
        army: {
          base: '#0B130D',        // Deep Stealth Woodland Canvas
          panel: '#111D13',       // Tactical Woodland Container
          card: '#162719',        // Tactical Indian Army Olive Card
          surface: '#1C3220',     // Elevated Olive Surface
          surfaceHover: '#233F28',// Interactive Hover
          border: '#2B4830',      // Camo Drab Border
          borderLight: '#3D6644', // Highlighted Chamfer Border
          borderGlow: '#22C55E',  // Radar Night-Vision Green Glow
          olive: '#4B5320',       // Authentic Indian Army Olive Green (OG)
          oliveDark: '#354522',   // Deep OG
          oliveLight: '#657D3E',  // Light OG highlight
          gold: '#D4AF37',        // Indian Army Insignia Gold / Brass
          brass: '#EAB308',       // Tactical Ordnance Yellow / Brass
          amber: '#F59E0B',       // Warning Amber
          radar: '#22C55E',       // Active Radar Green
          neon: '#00FF85',        // High-Voltage Neon Green
          danger: '#EF4444',      // Combat Red
          textPrimary: '#FFFFFF', // High-Contrast Crisp White Text
          textMuted: '#C5DCC7',   // High-Contrast Light Sage / Khaki
          textDim: '#95B899',     // Muted Sage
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
        'army-glow': '0 0 16px rgba(34, 197, 94, 0.22)',
        'army-gold': '0 0 14px rgba(212, 175, 55, 0.28)',
        'army-card': '0 4px 20px -2px rgba(0, 0, 0, 0.7), 0 0 10px rgba(43, 72, 48, 0.15)',
      },
      borderRadius: {
        '3xl': '24px',
        '4xl': '32px',
      }
    },
  },
  plugins: [],
}
