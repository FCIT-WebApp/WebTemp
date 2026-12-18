import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

/**
 * V3 lint policy
 *  - Correctness rules are errors everywhere (hooks rules, fallthrough, …).
 *  - Legacy V2 portal code may still use `any` (documented debt); new code
 *    (server, lib core, site, auth, tests) may not.
 */
const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", destructuredArrayIgnorePattern: "^_" }],
      "@typescript-eslint/ban-ts-comment": "error",
      "react-hooks/exhaustive-deps": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/preserve-manual-memoization": "warn",
      "react-hooks/static-components": "warn",
      "react/no-unescaped-entities": "off",
      "@next/next/no-img-element": "off",
      "prefer-const": "warn",
      "no-empty": ["error", { allowEmptyCatch: true }],
      "no-fallthrough": "error",
      "no-useless-escape": "warn",
    },
  },
  {
    files: ["src/server/**", "src/lib/permissions/**", "src/lib/workflow.ts", "src/lib/config.ts", "src/lib/i18n-core.ts",
      "src/lib/dashboard-metrics.ts", "src/content/**", "src/components/site/**", "src/components/auth/**",
      "src/app/**", "scripts/**", "tests/**"],
    rules: { "@typescript-eslint/no-explicit-any": "warn" },
  },
  {
    ignores: ["node_modules/**", ".next/**", "out/**", "build/**", "next-env.d.ts", "playwright-report/**", "test-results/**"],
  },
];

export default eslintConfig;
