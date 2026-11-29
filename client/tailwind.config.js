/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#FFFFFF',
        surface: '#FFFFFF',
        // User Palette 07:
        // #0C3B2E (Deep Forest Pine Green)
        // #6D9773 (Sage Green)
        // #BB8A52 (Warm Camel / Sand Tan)
        // #FFBA00 (Vibrant Golden Amber)
        pine: {
          DEFAULT: '#0C3B2E',
          50: '#F0F6F3',
          100: '#DCEDE5',
          200: '#BDDECFC',
          300: '#94C7B3',
          400: '#5BA78B',
          500: '#34886C',
          600: '#236E55',
          700: '#1B5643',
          800: '#144335',
          900: '#0C3B2E',
          950: '#06231B',
        },
        sage: {
          DEFAULT: '#6D9773',
          50: '#F4F7F5',
          100: '#E6ECE7',
          200: '#D0DDD2',
          300: '#AFC6B3',
          400: '#8EAD94',
          500: '#6D9773',
          600: '#557B5A',
          700: '#436147',
          800: '#384E3A',
          900: '#304232',
        },
        camel: {
          DEFAULT: '#BB8A52',
          50: '#FAF6F0',
          100: '#F4EADB',
          200: '#E8D5BA',
          300: '#D9BC93',
          400: '#CBA471',
          500: '#BB8A52',
          600: '#A3723E',
          700: '#835732',
          800: '#6C472E',
          900: '#5A3C2A',
        },
        gold: {
          DEFAULT: '#FFBA00',
          50: '#FFFBEA',
          100: '#FFF4C5',
          200: '#FFE985',
          300: '#FFD945',
          400: '#FFC715',
          500: '#FFBA00',
          600: '#DB9500',
          700: '#B06E00',
          800: '#8C5405',
          900: '#754508',
        },
        accentYellow: '#FFBA00',
        accentYellowHover: '#E5A700',
        accentNavy: '#0C3B2E',
        navyCard: '#0C3B2E',
        softBorder: '#E6EAE7',
        softGreen: '#F0F6F3',
        softYellow: '#FFFBEA',
        softBlue: '#EBF5FF',
        softRose: '#FEE8E8',
        charcoal: {
          900: '#0C3B2E',
          800: '#1C2B24',
          700: '#2D3E35',
          600: '#4A5E53',
          500: '#6D8276',
          400: '#94A69B',
          300: '#CBD5CD',
          200: '#E2E8E4',
          100: '#F1F4F2',
          50: '#F8FAF9',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'soft-sm': '0 2px 8px rgba(12, 59, 46, 0.04)',
        'soft-md': '0 8px 24px rgba(12, 59, 46, 0.06)',
        'soft-lg': '0 16px 36px rgba(12, 59, 46, 0.08)',
      },
      borderRadius: {
        '3xl': '24px',
        '4xl': '32px',
      }
    },
  },
  plugins: [],
}
