import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        pink: {
          primary: '#D15B86',
          dark: '#A83E66',
          light: '#F2C4D8',
          soft: '#FBF0F5',
        },
        cream: {
          DEFAULT: '#F4EDE3',
          light: '#FBF8F4',
        },
        brand: '#2B2722',
      },
      fontFamily: {
        prompt: ['Prompt', 'sans-serif'],
        sarabun: ['Sarabun', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
export default config
