export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        kb: {
          bg: "var(--kb-bg)",
          surface: "var(--kb-surface)",
          raised: "var(--kb-surface-raised)",
          input: "var(--kb-input)",
          border: "var(--kb-border)",
          "border-strong": "var(--kb-border-strong)",
          text: "var(--kb-text)",
          secondary: "var(--kb-text-secondary)",
          muted: "var(--kb-text-muted)",
          accent: "var(--kb-accent)",
          "accent-hover": "var(--kb-accent-hover)",
          "accent-border": "var(--kb-accent-border)",
          "accent-text": "var(--kb-accent-text)",
          "accent-surface": "var(--kb-accent-surface)",
          "on-accent": "var(--kb-on-accent)",
          four: "var(--kb-four)",
          "four-border": "var(--kb-four-border)",
          "four-surface": "var(--kb-four-surface)",
          "on-four": "var(--kb-on-four)",
          six: "var(--kb-six)",
          "six-border": "var(--kb-six-border)",
          "six-surface": "var(--kb-six-surface)",
          "on-six": "var(--kb-on-six)",
          danger: "var(--kb-danger)",
          "danger-border": "var(--kb-danger-border)",
          "danger-text": "var(--kb-danger-text)",
          "danger-surface": "var(--kb-danger-surface)",
          "on-danger": "var(--kb-on-danger)",
          warning: "var(--kb-warning)",
          "warning-border": "var(--kb-warning-border)",
          "warning-text": "var(--kb-warning-text)",
          "warning-surface": "var(--kb-warning-surface)",
          "on-warning": "var(--kb-on-warning)",
          "chart-bar": "var(--kb-chart-bar)",
          backdrop: "var(--kb-backdrop)"
        }
      }
    }
  },
  plugins: []
};
