/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Sora", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      colors: {
        bg:      "var(--bg)",
        card:    "var(--card)",
        surf:    "var(--surf)",
        accent:  "var(--accent)",
        accent2: "var(--accent2)",
        purple:  "var(--purple)",
        muted:   "var(--sub)",
        dim:     "var(--dim)",
        label:   "var(--text)",
        red:     "var(--red)",
        green:   "var(--green)",
        amber:   "var(--amber)",
        p1: "var(--p1)", p2: "var(--p2)", p3: "var(--p3)",
        p4: "var(--p4)", p5: "var(--p5)", p6: "var(--p6)",
        p7: "var(--p7)", p8: "var(--p8)",
      },
      borderColor: {
        DEFAULT: "var(--border)",
        hover:   "var(--hborder)",
      },
      borderRadius: {
        DEFAULT: "8px",
      },
      keyframes: {
        fadeUp:  { from: { opacity: "0", transform: "translateY(10px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        scaleIn: { from: { opacity: "0", transform: "scale(.96)" }, to: { opacity: "1", transform: "scale(1)" } },
        shimmer: { from: { backgroundPosition: "-800px 0" }, to: { backgroundPosition: "800px 0" } },
        pulse2:  { "0%,100%": { opacity: "1" }, "50%": { opacity: ".2" } },
      },
      animation: {
        "fade-up":  "fadeUp .32s ease both",
        "scale-in": "scaleIn .28s ease both",
        shimmer:    "shimmer 1.4s infinite",
        pulse2:     "pulse2 1.4s ease infinite",
      },
    },
  },
  plugins: [],
};
