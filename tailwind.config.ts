import type { Config } from "tailwindcss";

/**
 * Spotify-Style Flat 4-Color Palette (Zero Gradients)
 * ---------------------------------------------------
 * - corset : #000000 (Pure black Spotify canvas & ink on rosary surfaces)
 * - damask : #220C12 (Elevated dark espresso-burgundy cards, panels, navbar, player)
 * - rose   : #430102 (Deep velvet wine-red solid highlight, hover states, active blocks)
 * - rosary : #EBE0C2 (Warm cream text, primary CTA buttons, search bar, active pills)
 *
 * Excluded per design spec: gold brass (#C1914F), blood thirst (#9F0A10), and all gradients.
 */
const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        corset: "#000000",
        damask: "#220C12",
        rose: "#430102",
        rosary: "#EBE0C2",
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
        brand: ['"Montserrat"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        popup: "0 12px 32px rgba(0, 0, 0, 0.78)",
        "popup-hover": "0 22px 46px rgba(0, 0, 0, 0.92)",
        panel: "0 16px 40px rgba(0, 0, 0, 0.72)",
      },
    },
  },
  plugins: [],
};

export default config;
