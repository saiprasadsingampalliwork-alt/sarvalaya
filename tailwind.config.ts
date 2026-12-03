import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ground: "var(--ground)",
        band: "var(--band)",
        gold: "var(--gold)",
        saffron: "var(--saffron)",
        cream: "var(--cream)",
        card: "var(--card)",
        ink: "var(--ink)",
        price: "var(--price)",
        line: "var(--line)",
        "on-saffron": "var(--on-saffron)",
      },
      fontFamily: {
        sans: ["var(--font-mukta)", "Arial", "sans-serif"],
        serif: ["var(--font-cormorant)", "var(--font-mukta)", "Georgia", "serif"],
      },
    },
  },
};

export default config;
