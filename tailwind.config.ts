import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#17211d",
        muted: "#66736e",
        paper: "#fbfaf4",
        garden: "#2f7d6b",
        clay: "#c96f53",
        mist: "#e9eef1",
        wheat: "#e6c56d",
      },
      boxShadow: {
        soft: "0 20px 50px rgba(22, 33, 29, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
