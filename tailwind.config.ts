import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/app/**/*.{ts,tsx}", "./src/components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        makeine: {
          pink: "#ef5b8c",
          navy: "#1c2340",
          cream: "#fdf3e7"
        }
      }
    }
  },
  plugins: []
};

export default config;
