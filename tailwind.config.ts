import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "rgb(var(--brand-bg-rgb) / <alpha-value>)", 900: "rgb(var(--brand-bg-rgb) / <alpha-value>)", 800: "#070B14", 700: "#0A1020", 600: "#0E172B", 500: "#14203A" },
        electric: { DEFAULT: "rgb(var(--brand-primary-rgb) / <alpha-value>)", 600: "#0047CC", 400: "#3D8BFF" },
        sky: { DEFAULT: "rgb(var(--brand-accent-rgb) / <alpha-value>)", 400: "#3FD1FF" },
        silver: "#DCE5F5",
      },
      fontFamily: {
        sans: ["Cairo", "Inter", "Segoe UI", "system-ui", "-apple-system", "sans-serif"],
        display: ["Cairo", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        glow: "0 0 60px -12px rgba(0,91,255,0.55)",
        "glow-sm": "0 0 28px -10px rgba(0,191,255,0.6)",
        card: "0 20px 60px -30px rgba(0,0,0,0.9)",
      },
      backgroundImage: {
        "grid-faint":
          "linear-gradient(to right, rgba(221,229,240,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(221,229,240,0.06) 1px, transparent 1px)",
        "brand-radial":
          "radial-gradient(120% 80% at 50% -10%, rgba(0,91,255,0.30) 0%, rgba(0,191,255,0.10) 35%, rgba(5,7,13,0) 70%)",
      },
      animation: {
        "fade-up": "fadeUp .6s ease-out both",
        "pulse-slow": "pulse 6s ease-in-out infinite",
      },
      keyframes: {
        fadeUp: { "0%": { opacity: "0", transform: "translateY(12px)" }, "100%": { opacity: "1", transform: "none" } },
      },
    },
  },
  plugins: [],
};
export default config;
