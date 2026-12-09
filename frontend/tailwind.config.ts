import type { Config } from "tailwindcss";

const withAlpha = (v: string) => `rgb(var(${v}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" },
      screens: { "2xl": "1280px" },
    },
    extend: {
      colors: {
        /* ---- Semantic surfaces (auto light/dark via CSS variables) ---- */
        page: withAlpha("--bg"),
        surface: {
          DEFAULT: withAlpha("--surface"),
          2: withAlpha("--surface-2"),
          3: withAlpha("--surface-3"),
        },
        line: {
          DEFAULT: withAlpha("--line"),
          strong: withAlpha("--line-strong"),
        },
        ink: {
          DEFAULT: withAlpha("--ink"),
          2: withAlpha("--ink-2"),
          3: withAlpha("--ink-3"),
        },
        /* tinted brand surface used for chips / icon tiles */
        tint: withAlpha("--tint"),
        /* text that sits ON the tint chip — light mode uses brand-700,
           dark mode needs a lighter blue (brand-700 on dark tint is 1.3:1) */
        "on-tint": withAlpha("--on-tint"),

        /* ---- Brand Blue (unchanged identity) — #0B4F9C ---- */
        brand: {
          /* theme-aware text colour: light → brand-600, dark → brand-300 */
          DEFAULT: withAlpha("--brand-text"),
          text: withAlpha("--brand-text"),
          50: "#eef5fc",
          100: "#d6e6f8",
          200: "#aecdf1",
          300: "#7eafe6",
          400: "#4a8cd6",
          500: "#256fc0",
          600: "#0b4f9c",
          700: "#093f7d",
          800: "#083b73",
          900: "#062b56",
          950: "#041a36",
        },
        /* ---- Blood Red (unchanged identity) — #D62828 ---- */
        blood: {
          DEFAULT: withAlpha("--blood-text"),
          text: withAlpha("--blood-text"),
          50: "#fdecec",
          100: "#fbd0d0",
          200: "#f7a5a5",
          300: "#f07575",
          400: "#e74b4b",
          500: "#d62828",
          600: "#bf2020",
          700: "#a61e1e",
          800: "#841515",
          900: "#630e0e",
          950: "#3e0707",
        },
        success: {
          DEFAULT: withAlpha("--success-text"),
          text: withAlpha("--success-text"),
          50: "#ecfdf3",
          100: "#d1fadf",
          200: "#a7f3c4",
          500: "#16a34a",
          600: "#12a045",
          700: "#0c7d38",
        },
        warning: {
          DEFAULT: withAlpha("--warning-text"),
          text: withAlpha("--warning-text"),
          50: "#fffbeb",
          100: "#fef3c7",
          200: "#fde68a",
          500: "#f59e0b",
          600: "#d97706",
          700: "#b45309",
        },
        /* legacy aliases still referenced by older components */
        canvas: "#F4F6FA",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        display: ["var(--font-display)"],
      },
      fontSize: {
        /* App-scale type: tuned for Bengali line-height (Hind Siliguri) */
        "ui-xs": ["0.75rem", { lineHeight: "1.55", letterSpacing: "0.01em" }],
        "ui-sm": ["0.8125rem", { lineHeight: "1.6" }],
        "ui-base": ["0.9375rem", { lineHeight: "1.7" }],
        "ui-lg": ["1.0625rem", { lineHeight: "1.7" }],
        "title-xs": ["1rem", { lineHeight: "1.5", letterSpacing: "-0.005em", fontWeight: "600" }],
        "title-sm": ["1.125rem", { lineHeight: "1.45", letterSpacing: "-0.01em", fontWeight: "700" }],
        title: ["1.375rem", { lineHeight: "1.35", letterSpacing: "-0.015em", fontWeight: "700" }],
        "title-lg": ["1.75rem", { lineHeight: "1.32", letterSpacing: "-0.02em", fontWeight: "800" }],
        hero: ["2.25rem", { lineHeight: "1.28", letterSpacing: "-0.02em", fontWeight: "800" }],
        "hero-lg": ["3rem", { lineHeight: "1.22", letterSpacing: "-0.025em", fontWeight: "800" }],
        /* legacy display names kept so older pages still compile */
        "display-sm": ["2.25rem", { lineHeight: "1.28", letterSpacing: "-0.02em", fontWeight: "800" }],
        display: ["2.75rem", { lineHeight: "1.24", letterSpacing: "-0.02em", fontWeight: "800" }],
        "display-lg": ["3.5rem", { lineHeight: "1.18", letterSpacing: "-0.025em", fontWeight: "800" }],
      },
      boxShadow: {
        xs: "var(--shadow-xs)",
        soft: "var(--shadow-sm)",
        card: "var(--shadow-card)",
        "card-hover": "var(--shadow-card-hover)",
        float: "var(--shadow-float)",
        sheet: "var(--shadow-sheet)",
        glow: "0 12px 34px -14px rgb(11 79 156 / 0.45)",
        "glow-red": "0 12px 34px -14px rgb(214 40 40 / 0.45)",
        glass: "var(--shadow-sm)",
        "inner-line": "inset 0 1px 0 0 rgb(255 255 255 / 0.6)",
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #093f7d 0%, #0b4f9c 45%, #256fc0 100%)",
        "blood-gradient": "linear-gradient(135deg, #d62828 0%, #bf2020 100%)",
        "app-hero":
          "radial-gradient(120% 120% at 100% 0%, rgb(var(--tint) / 1) 0%, rgb(var(--surface) / 1) 55%)",
        shine: "linear-gradient(110deg, transparent 25%, rgba(255,255,255,0.5) 50%, transparent 75%)",
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.375rem",
        "4xl": "1.75rem",
      },
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
        app: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translate3d(0, 14px, 0)" },
          "100%": { opacity: "1", transform: "translate3d(0, 0, 0)" },
        },
        "fade-in": { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        "panel-in": {
          "0%": { opacity: "0", transform: "translate3d(0, 8px, 0) scale(0.99)" },
          "100%": { opacity: "1", transform: "translate3d(0, 0, 0) scale(1)" },
        },
        "sheet-up": {
          "0%": { opacity: "0", transform: "translate3d(0, 24px, 0)" },
          "100%": { opacity: "1", transform: "translate3d(0, 0, 0)" },
        },
        float: {
          "0%,100%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(0, -8px, 0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-800px 0" },
          "100%": { backgroundPosition: "800px 0" },
        },
        "pulse-ring": {
          "0%": { transform: "translateZ(0) scale(0.9)", opacity: "0.6" },
          "100%": { transform: "translateZ(0) scale(1.9)", opacity: "0" },
        },
        marquee: {
          "0%": { transform: "translate3d(0, 0, 0)" },
          "100%": { transform: "translate3d(-50%, 0, 0)" },
        },
        "gradient-pan": {
          "0%,100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        aurora: {
          "0%,100%": { transform: "translate3d(0,0,0) rotate(0deg) scale(1)" },
          "50%": { transform: "translate3d(2%, -3%, 0) rotate(8deg) scale(1.06)" },
        },
      },
      /* ---- একটাই z-index মই, যাতে ভাসমান জিনিসগুলো একে অপরকে ঢেকে না দেয় ----
         decoration 30 < nav 40 < floating 50 < banner 60 < docked nav 70
         < panel 80 < sheet 90 < toast 100 */
      zIndex: {
        nav: "40",
        floating: "50",
        banner: "60",
        dock: "70",
        panel: "80",
        sheet: "90",
        toast: "100",
      },
      animation: {
        "fade-up": "fade-up 0.55s cubic-bezier(0.22,1,0.36,1) both",
        "fade-in": "fade-in 0.4s cubic-bezier(0.22,1,0.36,1) both",
        "panel-in": "panel-in 0.34s cubic-bezier(0.16,1,0.3,1) both",
        "sheet-up": "sheet-up 0.42s cubic-bezier(0.16,1,0.3,1) both",
        float: "float 7s ease-in-out infinite",
        shimmer: "shimmer 1.6s infinite linear",
        "pulse-ring": "pulse-ring 2s cubic-bezier(0.4,0,0.6,1) infinite",
        marquee: "marquee 30s linear infinite",
        "gradient-pan": "gradient-pan 8s ease infinite",
        aurora: "aurora 18s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
