import nextConfig from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

// Framework and provider packages that must stay out of the inner layers (docs/ARCHITECTURE.md).
const frameworkAndProviders = [
  { group: ["next", "next/*"], message: "Inner layers must not depend on Next.js." },
  { group: ["react", "react-dom", "react/*"], message: "Inner layers must not depend on React." },
  { group: ["@supabase/*"], message: "Use a port in src/interfaces instead of Supabase." },
  { group: ["@anthropic-ai/*"], message: "Use the StoryGenerator / ContentReviewer ports." },
  { group: ["@google-cloud/*"], message: "Use the NarrationSynthesizer port." },
];

const outerLayers = [
  { group: ["@/infrastructure/*", "**/infrastructure/*"], message: "Inner layers must not import adapters." },
  { group: ["@/ui/*", "**/ui/*"], message: "Inner layers must not import UI." },
  { group: ["@/app/*"], message: "Inner layers must not import routes." },
];

const config = [
  { ignores: [".next/**", "node_modules/**", "playwright-report/**", "test-results/**", "next-env.d.ts"] },
  ...nextConfig,
  ...nextTypescript,
  // eslint-plugin-react's version auto-detection calls an API removed in ESLint 10.
  { settings: { react: { version: "19.3" } } },
  {
    files: ["src/domain/**", "src/schemas/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...frameworkAndProviders,
            ...outerLayers,
            {
              group: ["@/application/*", "**/application/*"],
              message: "Domain must not import application code.",
            },
            { group: ["@/interfaces/*", "**/interfaces/*"], message: "Domain must not import ports." },
          ],
        },
      ],
    },
  },
  {
    files: ["src/application/**", "src/interfaces/**"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [...frameworkAndProviders, ...outerLayers] }],
    },
  },
];

export default config;
