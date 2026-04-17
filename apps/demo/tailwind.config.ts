import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./node_modules/@link1987/llm-byok-react/dist/**/*.js",
  ],
  plugins: [typography],
};

export default config;
