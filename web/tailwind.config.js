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
          "on-accent-muted": "var(--kb-on-accent-muted)",
          "accent-divider": "var(--kb-accent-divider)",
          "accent-track": "var(--kb-accent-track)",
          four: "var(--kb-four)",
          "four-border": "var(--kb-four-border)",
          "four-surface": "var(--kb-four-surface)",
          "on-four": "var(--kb-on-four)",
          six: "var(--kb-six)",
          "six-border": "var(--kb-six-border)",
          "six-surface": "var(--kb-six-surface)",
          "on-six": "var(--kb-on-six)",
          wicket: "var(--kb-wicket)",
          "wicket-border": "var(--kb-wicket-border)",
          "wicket-surface": "var(--kb-wicket-surface)",
          "on-wicket": "var(--kb-on-wicket)",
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
          ball: "var(--kb-ball)",
          "ball-text": "var(--kb-ball-text)",
          "chart-bar": "var(--kb-chart-bar)",
          backdrop: "var(--kb-backdrop)"
        }
      }
    }
  },
  plugins: []
};
