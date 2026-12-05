import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        night: "#0d0a1f",
        plum: "#1a1338",
        iris: "#2c2160",
        lav: "#b9a8ff",
        ink: "#ece8ff",
        mute: "#8d85b8",
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
