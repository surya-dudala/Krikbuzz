export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "Manrope", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"]
      },
      colors: {
        kb: {
          bg: "var(--kb-bg)",
          surface: "var(--kb-surface)",
          raised: "var(--kb-surface-raised)",
          border: "var(--kb-border)",
          "border-strong": "var(--kb-border-strong)",
          text: "var(--kb-text)",
          secondary: "var(--kb-text-secondary)",
          accent: "var(--kb-accent)",
          "accent-hover": "var(--kb-accent-hover)",
          "accent-surface": "var(--kb-accent-surface)",
          "on-accent": "var(--kb-on-accent)",
          teal: "var(--kb-accent-2)",
          "teal-surface": "var(--kb-accent-2-surface)",
          "on-teal": "var(--kb-on-accent-2)",
          danger: "var(--kb-danger)",
          "danger-surface": "var(--kb-danger-surface)",
          "on-danger": "var(--kb-on-danger)",
          gold: "var(--kb-highlight)",
          "gold-surface": "var(--kb-highlight-surface)",
          "on-gold": "var(--kb-on-highlight)",
          crimson: "var(--kb-crimson)",
          "crimson-hover": "var(--kb-crimson-hover)",
          "on-crimson": "var(--kb-on-crimson)",
          backdrop: "var(--kb-backdrop)"
        }
      }
    }
  },
  plugins: []
};
