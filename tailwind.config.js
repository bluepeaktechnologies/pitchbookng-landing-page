/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Venues pages (Claude Design canvas "PitchBook Venues pages")
        pb: {
          green: "#0F6F3E",
          "green-dark": "#0A5230",
          ink: "#16201A",
          body: "#2A332D",
          muted: "#4A5550",
          subtle: "#5B675F",
          line: "#E3EAE6",
          "line-soft": "#EEF2EF",
          field: "#CFDCD4",
          tint: "#EEF6F1",
          mint: "#F2FBF6",
          "mint-line": "#CDEEDD",
          open: "#16A34A",
          closed: "#9AA6A0",
          star: "#F5B301",
        },
      },
      fontFamily: {
        venue: ["Inter", "Helvetica Neue", "Arial", "sans-serif"],
        brand: ["Poppins", "sans-serif"],
      },
    },
  },
  plugins: [],
};
