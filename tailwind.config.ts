import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        mstr: {
          DEFAULT: "#3B82F6",
          light: "#60A5FA",
          dark: "#2563EB",
        },
        btc: {
          DEFAULT: "#F59E0B",
          light: "#FBBF24",
          dark: "#D97706",
        },
        strc: {
          DEFAULT: "#10B981",
          light: "#34D399",
          dark: "#059669",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          dark: "#12121A",
        },
        background: {
          DEFAULT: "#F8FAFC",
          dark: "#0A0A0F",
        },
        border: {
          DEFAULT: "#E2E8F0",
          dark: "#1E1E2E",
        },
      },
      fontFamily: {
        mono: [
          "SF Mono",
          "Fira Code",
          "Fira Mono",
          "Roboto Mono",
          "monospace",
        ],
      },
    },
  },
  plugins: [],
};
export default config;
