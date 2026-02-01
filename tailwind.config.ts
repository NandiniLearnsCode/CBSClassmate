import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        cbs: {
          blue: '#002868',
          lightblue: '#4A90D9',
          gray: '#6B7280',
        },
      },
    },
  },
  plugins: [],
}
export default config
