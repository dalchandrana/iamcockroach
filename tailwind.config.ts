import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0F0F0F",
        surface: "#1E1A17",
        primary: {
          DEFAULT: "#C45F00",
          foreground: "#F5F0E8",
        },
        accent: {
          DEFAULT: "#7FFF00",
          foreground: "#0F0F0F",
        },
        foreground: "#F5F0E8",
        muted: {
          DEFAULT: "#8A8070",
          foreground: "#8A8070",
        },
        charcoal: "#1A1A1A",
        border: "#2A2520",
        card: {
          DEFAULT: "#1E1A17",
          foreground: "#F5F0E8",
        },
      },
      fontFamily: {
        syne: ["var(--font-syne)", "sans-serif"],
        body: ["var(--font-ibm-plex)", "sans-serif"],
        mono: ["var(--font-ibm-mono)", "monospace"],
        bebas: ["var(--font-bebas)", "sans-serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "amber-glow": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(196, 95, 0, 0)" },
          "50%": { boxShadow: "0 0 20px 4px rgba(196, 95, 0, 0.4)" },
        },
      },
      animation: {
        "amber-glow": "amber-glow 2s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
