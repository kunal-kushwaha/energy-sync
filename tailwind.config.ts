import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "insights-blue": "#00A3E0",
        "insights-green": "#78BE20",
        "insights-yellow": "#FFCD00",
        "insights-red": "#E4002B",
        "glass-bg": "#0F172A",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "mesh-blue": "radial-gradient(ellipse 80% 50% at 20% 20%, rgba(0, 163, 224, 0.2) 0%, transparent 50%)",
        "mesh-yellow": "radial-gradient(ellipse 80% 50% at 80% 80%, rgba(255, 205, 0, 0.15) 0%, transparent 50%)",
        "mesh-green": "radial-gradient(ellipse 60% 40% at 70% 30%, rgba(120, 190, 32, 0.15) 0%, transparent 50%)",
        "mesh-red": "radial-gradient(ellipse 60% 40% at 30% 70%, rgba(228, 0, 43, 0.1) 0%, transparent 50%)",
      },
      animation: {
        "pulse-slow": "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "shimmer": "shimmer 2s ease-in-out infinite",
        "mesh-float": "mesh-float 15s ease-in-out infinite",
        "float": "float 6s ease-in-out infinite",
        "spin-slow": "spin 20s linear infinite",
        "fade-in": "fade-in 0.5s ease-out",
        "slide-up": "slide-up 0.5s ease-out",
        "scale-in": "scale-in 0.3s ease-out",
      },
      keyframes: {
        shimmer: {
          "0%, 100%": { backgroundPosition: "200% 0" },
          "50%": { backgroundPosition: "-200% 0" },
        },
        "mesh-float": {
          "0%, 100%": { opacity: "0.6", transform: "scale(1) translate(0, 0)" },
          "50%": { opacity: "0.9", transform: "scale(1.05) translate(2%, 2%)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-up": {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.9)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
      backdropBlur: {
        xl: "24px",
      },
    },
  },
  plugins: [],
};
export default config;
