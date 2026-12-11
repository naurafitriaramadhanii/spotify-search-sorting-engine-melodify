import type { Config } from "tailwindcss";

/**
 * MP088 Editorial Dark Mesh Color Palette
 * ---------------------------------------
 * - Hēi Sè Black      : #142030 (Deep navy canvas & high-contrast ink on light pills)
 * - Blue Whale        : #1E3442 (Elevated cards, drawers, player bar surfaces)
 * - Pico Eggplant     : #732553 (Rich plum accents, gradient bridges, active containers)
 * - Stellar Strawberry: #FF5C8D (Primary vibrant CTA, active pills, hearts, seekbar)
 * - Siesta Tan        : #E9D8C8 (Warm cream typography, high-contrast search surface)
 * - Grauzone          : #85A3B2 (Muted steel-blue secondary labels & icons)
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
        heise: "#142030",
        whale: "#1E3442",
        eggplant: "#732553",
        strawberry: "#FF5C8D",
        siesta: "#E9D8C8",
        grauzone: "#85A3B2",
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
        retro: ['"Fraunces"', "Georgia", "serif"],
      },
      boxShadow: {
        "strawberry-glow": "0 0 28px -6px rgba(255, 92, 141, 0.55)",
        "eggplant-glow": "0 0 34px -8px rgba(115, 37, 83, 0.65)",
        "siesta-glow": "0 0 24px -8px rgba(233, 216, 200, 0.4)",
        card: "0 16px 36px -18px rgba(8, 14, 24, 0.85)",
      },
      backgroundImage: {
        "mp088-hero":
          "linear-gradient(135deg, #142030 0%, #1E3442 38%, #732553 76%, #FF5C8D 100%)",
        "mp088-plum":
          "linear-gradient(135deg, #732553 0%, #FF5C8D 100%)",
        "mp088-warm":
          "linear-gradient(135deg, #FF5C8D 0%, #732553 55%, #1E3442 100%)",
        "mp088-soft":
          "linear-gradient(135deg, #E9D8C8 0%, #FF5C8D 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
