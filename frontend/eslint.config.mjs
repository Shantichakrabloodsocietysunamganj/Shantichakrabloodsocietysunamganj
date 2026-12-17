import { FlatCompat } from "@eslint/eslintrc";
import path from "node:path";
import { fileURLToPath } from "node:url";

// `next lint` Next.js 16-এ সরে যাবে, তাই ESLint CLI-তে মাইগ্রেট করা হয়েছে।
// নিয়মগুলো পুরোনো `.eslintrc.json`-এর সমান: next/core-web-vitals + কাস্টম নিয়ম।
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const config = [
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "coverage/**",
    ],
  },
  ...compat.extends("next/core-web-vitals"),
  {
    rules: {
      "@next/next/no-page-custom-font": "off",
      "no-console": ["error", { allow: ["error", "warn"] }],
      "prefer-const": "error",
      "no-var": "error",
    },
  },
  {
    // CLI স্ক্রিপ্ট — console.log-ই তাদের আউটপুট।
    files: ["scripts/**/*.mjs"],
    rules: {
      "no-console": "off",
    },
  },
];

export default config;
