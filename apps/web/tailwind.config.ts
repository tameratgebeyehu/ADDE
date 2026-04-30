import type { Config } from "tailwindcss";
import { colors, radius } from "../../../packages/ui/src/tokens";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: colors.background,
        foreground: colors.onBackground,
        primary: {
          DEFAULT: colors.primaryContainer,
          foreground: colors.onPrimaryContainer,
        },
        secondary: {
          DEFAULT: colors.secondary,
          foreground: colors.onSecondary,
        },
        surface: {
          DEFAULT: colors.surface,
          container: colors.surfaceContainer,
          high: colors.surfaceContainerHigh,
          highest: colors.surfaceContainerHighest,
        },
        accent: colors.secondaryFixed,
        error: colors.error,
        success: colors.success,
        warning: colors.warning,
      },
      borderRadius: {
        xl: "1rem", // 16px
        '2xl': "2rem", // 32px
        full: "9999px",
      },
      fontFamily: {
        headline: ["Manrope", "sans-serif"],
        body: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
