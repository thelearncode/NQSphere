import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        // The colours of the mockups (docs/mockups/*.html, :root): warm greys, ONE accent (blue), and red and orange only
        // for alerts (docs/base-bocetos.md). Used by the app frame and the new screens.
        nq: {
          // page, acc and accbg follow the mode (app/globals.css: Admin mode is violet), as channels so /30 still works.
          page: "rgb(var(--nq-page-rgb) / <alpha-value>)",
          hover: "#F1F0EC",
          line: "#E7E6E1",
          line2: "#D6D4CC",
          ink: "#1F1F1D",
          ink2: "#5F5E5A",
          ink3: "#8A8984",
          acc: "rgb(var(--nq-acc-rgb) / <alpha-value>)",
          accbg: "rgb(var(--nq-accbg-rgb) / <alpha-value>)",
          // The colour of the area of a block of the menu (app/globals.css, data-area).
          area: "rgb(var(--nq-area-rgb) / <alpha-value>)",
          areabg: "rgb(var(--nq-areabg-rgb) / <alpha-value>)",
          bad: "#A32D2D",
          badbg: "#FCEBEB",
          badfill: "#E24B4A",
          warn: "#854F0B",
          warnbg: "#FAEEDA",
          warnfill: "#EF9F27",
          ok: "#3B6D11",
          okbg: "#EAF3DE",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [animate],
} satisfies Config;
