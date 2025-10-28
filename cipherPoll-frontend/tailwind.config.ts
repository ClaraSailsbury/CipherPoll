import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cipher: {
          bg: "#0A0E1A",
          card: "#1A1F2E",
          border: "#2A3F5F",
          primary: "#0066FF",
          secondary: "#00CCFF",
          accent: "#6600FF",
          green: "#00FF66",
        },
      },
    },
  },
  plugins: [],
};

export default config;

