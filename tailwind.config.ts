import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#0B1220',
        amber: '#FFB020',
        danger: '#FF3B30',
        success: '#35D07F',
      },
      keyframes: {
        'float-in': {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '0.75' },
          '50%': { opacity: '1' },
        },
        'flash': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.35' },
        },
      },
      animation: {
        'float-in': 'float-in 0.28s ease-out both',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
        flash: 'flash 0.6s steps(2, end) infinite',
      },
    },
  },
  plugins: [],
};

export default config;
