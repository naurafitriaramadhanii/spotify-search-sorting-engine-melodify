import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#142030",
          deep: "#0E1724",
          surface: "#1E3442",
        },
        violet: {
          slate: "#241C40",
          electric: "#6F4BF2",
          lavender: "#A38DF2",
        },
        neon: {
          lime: "#CDF27E",
          pink: "#FF5C8D",
          plum: "#732553",
        },
        sand: {
          warm: "#E9D8C8",
        },
        steel: {
          muted: "#85A3B2",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        "lime-glow": "0 0 24px -4px rgba(205, 242, 126, 0.45)",
        "purple-glow": "0 0 32px -6px rgba(111, 75, 242, 0.45)",
        "pink-glow": "0 0 32px -6px rgba(255, 92, 141, 0.4)",
        card: "0 14px 34px -16px rgba(6, 10, 20, 0.75)",
      },
      backgroundImage: {
        "mesh-dark":
          "radial-gradient(ellipse 65% 50% at 15% -5%, rgba(111, 75, 242, 0.22), transparent 60%), radial-gradient(ellipse 55% 45% at 88% 8%, rgba(115, 37, 83, 0.34), transparent 58%), radial-gradient(ellipse 50% 40% at 50% 100%, rgba(36, 28, 64, 0.65), transparent 65%)",
        "gradient-pink-plum": "linear-gradient(135deg, #FF5C8D 0%, #732553 100%)",
        "gradient-purple-pink": "linear-gradient(135deg, #6F4BF2 0%, #FF5C8D 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
