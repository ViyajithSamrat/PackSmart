/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'sans-serif'],
      },
      colors: {
        gray: {
          950: '#03030a',
          900: '#0d0d1a',
          850: '#111127',
          800: '#1a1a2e',
          700: '#252545',
          600: '#3a3a62',
        },
        indigo: {
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'accent-gradient': 'linear-gradient(135deg, #6366f1 0%, #a78bfa 50%, #38bdf8 100%)',
      },
      animation: {
        'float': 'float 3.5s ease-in-out infinite',
        'shimmer': 'shimmer 1.5s infinite',
        'pulse-glow': 'pulse-glow 2.5s ease-in-out infinite',
        'fadeInUp': 'fadeInUp 0.4s ease-out forwards',
        'spin-slow': 'spin 3s linear infinite',
      },
      boxShadow: {
        'glow': '0 0 20px rgba(99, 102, 241, 0.3)',
        'glow-lg': '0 0 40px rgba(99, 102, 241, 0.2)',
        'card': '0 4px 24px rgba(0,0,0,0.4)',
      },
      borderColor: {
        DEFAULT: 'rgba(99, 102, 241, 0.15)',
      },
    },
  },
  plugins: [],
}
