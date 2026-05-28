/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "primary": "#070235",
        "secondary": "#006c4a",
        "on-secondary": "#ffffff",
        "secondary-container": "#82f5c1",
        "on-secondary-container": "#00714e",
        "surface-variant": "#e5e1e6",
        "on-surface-variant": "#47464f",
        "outline": "#787680",
        "outline-variant": "#c8c5d0",
        "error": "#ba1a1a",
        "error-container": "#ffdad6",
        "on-error-container": "#93000a",
        "surface-container": "#f1ecf2",
        "surface-container-low": "#f6f2f7",
        "background": "#f4f3f8",
        "tertiary-fixed": "#e8def8",
        "tertiary-fixed-dim": "#ccbedb",
        "on-tertiary-fixed-variant": "#4a4458"
      },
      fontFamily: {
        sans: ["Lexend", "sans-serif"],
      },
    },
  },
  plugins: [],
}
